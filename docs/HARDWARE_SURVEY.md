# Hardware survey: what scanners and printers do parking lots actually use?

Supervisor task (meeting 5): find out what scanners parking spaces have, and whether a printer is attached.
Visit 5 to 10 places (street lots, mall basements, market parking, a hospital). Ask the attendant, and take a photo
only with permission.

| # | Question | Why it matters for the app |
|---|---|---|
| 1 | Place name, type (mall / market / street / hospital), area | Coverage and categories |
| 2 | How do vehicles enter and leave? (barrier, attendant at a gate, honour system) | Where the QR flow fits |
| 3 | Is a ticket issued today? Paper slip, card, token, nothing? | What the driver already receives |
| 4 | What device does the attendant use? (phone, handheld machine, PC, nothing) | Which device runs the worker app |
| 5 | Is there a scanner? Type: barcode, QR, RFID, number-plate camera | Whether QR is new or familiar |
| 6 | Is a printer attached? Built into the handheld, Bluetooth, USB, none | Decides the `TicketPrinter` implementation |
| 7 | Brand/model of handheld or printer, if visible | Library compatibility |
| 8 | Does the attendant have mobile data or Wi-Fi? Which provider? How often does it drop? | Offline design and sync interval |
| 9 | Rates: bike / car, grace period, free hours | Fee calculation and the free/paid label |
| 10 | Peak hours and how many vehicles enter per hour | Scan speed and outage sizing |
| 11 | Would the attendant use a phone app? What would stop them? | Adoption risk |

## How the answers change the build

| If you find... | Then... |
|---|---|
| Attendants have a smartphone, no printer | Show the QR on screen (the default `ScreenOnlyPrinter`) |
| Bluetooth thermal printers | Implement `BluetoothEscPosPrinter` behind `TicketPrinter` |
| Handhelds with a built-in printer (Android POS) | Build the worker app as an Android APK on that device; printing goes through the device's SDK |
| Paper slips only, no devices | Pilot with the attendant's own phone; QR printed on a pre-numbered slip is a later option |
