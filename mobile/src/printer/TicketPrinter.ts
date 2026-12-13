// Hardware is still undecided (supervisor task: which scanners/printers do parking lots actually have?).
// The rest of the app only talks to this interface, so the answer can be plugged in later without rewrites.
export interface PrintableTicket { ticketId: string; vehicleType: string; issuedAt: number; qr: string }

export interface TicketPrinter {
  readonly name: string;
  print(ticket: PrintableTicket): Promise<void>;
}

/** Default: no printer. The QR is shown on the phone screen for the driver to photograph or scan. */
export class ScreenOnlyPrinter implements TicketPrinter {
  readonly name = 'Show on screen';
  async print(): Promise<void> { /* nothing to do, the ticket modal already shows the QR */ }
}

// TODO after the hardware survey: BluetoothEscPosPrinter implements TicketPrinter
//   (Bluetooth thermal receipt printers usually speak ESC/POS; verify the library supports your Expo SDK first).

export const activePrinter: TicketPrinter = new ScreenOnlyPrinter();
