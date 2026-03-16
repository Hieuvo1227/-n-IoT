#ifndef DOOR_CONTROLLER_H
#define DOOR_CONTROLLER_H

#include <Arduino.h>
#include "config.h"

enum class DoorState { IDLE, OPENING, DENYING };

class DoorController {
public:
    static void setup();
    static void loop();
    static void openDoor();
    static void denyAccess();

private:
    static DoorState _state;
    static unsigned long _stateStartTime;
    static int _beepCount;
};

#endif // DOOR_CONTROLLER_H
