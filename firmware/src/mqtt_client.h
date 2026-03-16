#ifndef MQTT_CLIENT_H
#define MQTT_CLIENT_H

#include <PubSubClient.h>
#include <WiFi.h>

class MqttClient {
public:
    static void setup();
    static void loop();
    static void publish(const char* topic, const char* payload);
    static bool connected();
    static void setCallback(void (*callback)(char*, uint8_t*, unsigned int));

private:
    static void reconnect();
};

#endif // MQTT_CLIENT_H
