#ifndef GPS_POWER_H
#define GPS_POWER_H

#include <stdint.h>
#include "stm32f0xx_hal.h"

/**
 * @file gps_power.h
 * @brief GPS and Power consumption tracking functions
 * 
 * This module combines GPS location data with power consumption readings
 * to send unified telemetry data to the dashboard API
 */

/* Configuration */
#define POWER_SENSOR_ADC_CHANNEL 0
#define GPS_POWER_UPDATE_INTERVAL_MS 10000  // 10 seconds
#define POWER_SENSOR_VOLTAGE_REF 3.3f
#define POWER_SENSOR_ADC_BITS 12
#define ACS712_OFFSET_VOLTAGE 2.5f
#define ACS712_SENSITIVITY_MVA 185      // mV per Amp for 5A variant
#define TYPICAL_SYSTEM_VOLTAGE 48.0f    // 48V system

/* Data structures */
typedef struct {
  float latitude;
  float longitude;
  float power_kw;
  uint32_t timestamp;
  float accuracy;
  char gps_quality[16];
} gps_power_data_t;

/* Function declarations */

/**
 * Initialize power sensor ADC
 */
void gps_power_init(ADC_HandleTypeDef *hadc);

/**
 * Read power consumption from current sensor
 * 
 * @return Power consumption in Watts
 */
uint16_t read_power_consumption_mw(void);

/**
 * Format GPS coordinates from raw string
 */
float parse_gps_coordinate(const char *raw_coord, char *direction);

/**
 * Build JSON payload for API
 * 
 * @param buffer Output buffer
 * @param size Buffer size
 * @param booking_id Booking ID
 * @param farmer_id Farmer ID
 * @param tool_id Tool ID
 * @param gps_position GPS string from module
 * @param power Power in mW
 * @return Buffer length
 */
uint16_t build_gps_power_json(
  char *buffer,
  uint16_t size,
  uint16_t booking_id,
  uint16_t farmer_id,
  uint16_t tool_id,
  const char *gps_position,
  uint16_t power_mw
);

/**
 * Send GPS + Power data to server
 * 
 * @param sim SIM808 module instance
 * @param booking_id Active booking ID
 * @param farmer_id Farmer ID
 * @param tool_id Tool ID
 * @param gps_position GPS data string
 * @return 1 if successful, 0 otherwise
 */
uint8_t send_gps_power_to_server(
  SIM808_typedef *sim,
  uint16_t booking_id,
  uint16_t farmer_id,
  uint16_t tool_id,
  const char *gps_position
);

#endif // GPS_POWER_H
