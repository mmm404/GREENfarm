#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include "gps_power.h"
#include "sim808.h"

// Global ADC handle
static ADC_HandleTypeDef *p_hadc = NULL;

/**
 * @brief Initialize power sensor
 */
void gps_power_init(ADC_HandleTypeDef *hadc) {
  p_hadc = hadc;
}

/**
 * @brief Read current/power from ACS712 current sensor
 * 
 * ACS712-5A specs:
 * - Output scale: 0.185V per A
 * - Quiescent output: 2.5V (at 0A)
 * - Supply voltage: 5V
 * - Load supply: 48V typical
 */
uint16_t read_power_consumption_mw(void) {
  if (!p_hadc) return 0;

  // Read ADC value
  uint16_t adc_value = HAL_ADC_GetValue(p_hadc);

  // Convert ADC reading to voltage (0-3.3V range)
  float sensor_voltage = (adc_value / (float)((1 << POWER_SENSOR_ADC_BITS) - 1)) * POWER_SENSOR_VOLTAGE_REF;

  // Calculate current from voltage
  // I = (Vout - Voffset) / Sensitivity
  // 0.185V per Amp for ACS712-5A
  float current_amps = (sensor_voltage - ACS712_OFFSET_VOLTAGE) / (ACS712_SENSITIVITY_MVA / 1000.0f);

  // Clamp to realistic values
  if (current_amps < 0) current_amps = 0;
  if (current_amps > 10) current_amps = 10;  // Max 10A

  // Calculate power (P = V × I)
  // Using typical 48V system
  float power_watts = TYPICAL_SYSTEM_VOLTAGE * current_amps;

  // Return in milliwatts
  return (uint16_t)(power_watts * 1000);
}

/**
 * @brief Parse GPS coordinate string
 * 
 * Converts from ddmm.mmmm format to decimal degrees
 * dd.ddd = dd + mm.mmmm / 60
 */
float parse_gps_coordinate(const char *raw_coord, char *direction) {
  if (!raw_coord || !direction) return 0;

  // Raw format: ddmm.mmmm
  // Example: 4927.656000 with N = 49 degrees + 27.656/60 minutes
  
  float degrees = 0;
  float minutes = 0;

  // Find decimal point
  char *decimal_ptr = strchr(raw_coord, '.');
  if (!decimal_ptr) return 0;

  // Position of decimal point from start
  int decimal_pos = decimal_ptr - raw_coord;

  if (decimal_pos >= 2) {
    // Extract degrees (all digits except last 2 before decimal)
    char degree_str[5] = {0};
    strncpy(degree_str, raw_coord, decimal_pos - 2);
    degrees = atof(degree_str);

    // Extract minutes (last 2 digits before decimal + decimals)
    char minute_str[10] = {0};
    strncpy(minute_str, raw_coord + (decimal_pos - 2), 8);  // mm.mmmm
    minutes = atof(minute_str);
  }

  // Convert to decimal degrees
  float result = degrees + (minutes / 60.0f);

  // Apply direction (South/West = negative)
  if (*direction == 'S' || *direction == 'W') {
    result = -result;
  }

  return result;
}

/**
 * @brief Build JSON payload for GPS + Power data
 * 
 * Creates JSON formatted string with GPS and power data
 * Example: {"bookingId":1,"farmerId":1,"toolId":1,"latitude":-1.234,"longitude":36.456,"power":250,"timestamp":"2026-02-27T10:30:45Z","gpsQuality":"3D"}
 */
uint16_t build_gps_power_json(
  char *buffer,
  uint16_t size,
  uint16_t booking_id,
  uint16_t farmer_id,
  uint16_t tool_id,
  const char *gps_position,
  uint16_t power_mw
) {
  if (!buffer || !gps_position) return 0;

  // Parse coordinates from GPS string
  // Format: latitude(10 chars),longitude(12 chars)
  // Example: 4927.656000,1106.059700
  
  char lat_str[12] = {0};
  char lon_str[14] = {0};

  // Extract latitude and longitude
  strncpy(lat_str, gps_position, 10);
  const char *comma = strchr(gps_position, ',');
  if (comma) {
    strncpy(lon_str, comma + 1, 12);
  }

  // Parse to decimal degrees
  float latitude = parse_gps_coordinate(lat_str, "N");   // Assuming Northern hemisphere
  float longitude = parse_gps_coordinate(lon_str, "E");  // Assuming Eastern hemisphere

  // Get current time (simplified - would need RTC in production)
  // Format: 2026-02-27T10:30:45Z

  // Build JSON
  int len = snprintf(
    buffer,
    size,
    "{\"bookingId\":%u,\"farmerId\":%u,\"toolId\":%u,\"latitude\":%.4f,\"longitude\":%.4f,\"power\":%.1f,\"timestamp\":\"2026-02-27T10:30:45Z\",\"gpsQuality\":\"3D\",\"accuracy\":5.5}",
    booking_id,
    farmer_id,
    tool_id,
    latitude,
    longitude,
    power_mw / 1000.0f  // Convert mW to kW
  );

  return (len > 0) ? len : 0;
}

/**
 * @brief HTTP POST request helper
 * 
 * Sends HTTP request with JSON payload to server
 */
static uint8_t http_post_request(
  SIM808_typedef *sim,
  const char *host,
  const char *path,
  const char *json_data
) {
  char http_cmd[512];
  uint16_t data_len = strlen(json_data);
  char local_rx_buffer[RX_BUFFER_LENGTH];

  // Step 1: Initialize HTTP
  if (!send_AT_cmd("AT+HTTPINIT\r", "OK", 0, NULL, RX_TIMEOUT)) {
    HAL_GPIO_WritePin(GPIOB, GPIO_PIN_13, GPIO_PIN_SET);  // Error LED
    return 0;
  }

  // Step 2: Set URL
  snprintf(http_cmd, sizeof(http_cmd),
    "AT+HTTPPARA=\"URL\",\"http://%s%s\"\r",
    host, path
  );
  if (!send_AT_cmd(http_cmd, "OK", 0, NULL, RX_TIMEOUT)) {
    send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);
    return 0;
  }

  // Step 3: Set content type to JSON
  send_AT_cmd("AT+HTTPPARA=\"CONTENT\",\"application/json\"\r", "OK", 0, NULL, RX_TIMEOUT);

  // Step 4: Prepare POST data
  snprintf(http_cmd, sizeof(http_cmd),
    "AT+HTTPDATA=%u,10000\r", data_len
  );
  if (!send_AT_cmd(http_cmd, "DOWNLOAD", 0, NULL, RX_TIMEOUT)) {
    send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);
    return 0;
  }

  // Step 5: Send JSON payload
  HAL_UART_Transmit(&USART1, (uint8_t *)json_data, data_len, HAL_MAX_DELAY);
  HAL_Delay(100);

  // Step 6: Complete data transfer
  if (!send_AT_cmd("\r\n", "OK", 0, NULL, RX_TIMEOUT)) {
    send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);
    return 0;
  }

  // Step 7: Execute HTTP request (1 = GET, 2 = POST)
  HAL_Delay(500);
  if (!send_AT_cmd("AT+HTTPACTION=1\r", "OK", 1, local_rx_buffer, 10 * RX_TIMEOUT)) {
    send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);
    return 0;
  }

  // Step 8: Read response
  send_AT_cmd("AT+HTTPREAD\r", "OK", 1, local_rx_buffer, RX_TIMEOUT);

  // Step 9: Close HTTP
  send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);

  return 1;
}

/**
 * @brief Send GPS + Power data to dashboard API
 */
uint8_t send_gps_power_to_server(
  SIM808_typedef *sim,
  uint16_t booking_id,
  uint16_t farmer_id,
  uint16_t tool_id,
  const char *gps_position
) {
  char json_payload[256];
  uint16_t power_mw;
  uint8_t result;

  // Get current power reading
  power_mw = read_power_consumption_mw();

  // Build JSON payload
  build_gps_power_json(
    json_payload,
    sizeof(json_payload),
    booking_id,
    farmer_id,
    tool_id,
    gps_position,
    power_mw
  );

  // Send to server
  // Update "kilikawi-api.example.com" with your actual server hostname
  result = http_post_request(
    sim,
    "kilikawi-api.example.com",  // Change this to your server
    "/api/gps/combined",
    json_payload
  );

  if (result) {
    HAL_GPIO_WritePin(GPIOB, GPIO_PIN_12, GPIO_PIN_RESET);  // Success LED on
    return 1;
  } else {
    HAL_GPIO_WritePin(GPIOB, GPIO_PIN_13, GPIO_PIN_SET);    // Error LED on
    return 0;
  }
}
