#ifndef RFID_READER_H
#define RFID_READER_H

#include <Arduino.h>
#include <MFRC522.h>
#include <SPI.h>

class RFIDReader {
public:
    static void setup();
    static void loop();
    static String getUID();
    static void publishAccessRequest(String rfid_uid);

private:
    static String uidToString(byte* buffer, byte bufferSize);
};

#endif // RFID_READER_H
