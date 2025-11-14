import net from "net";

class PrinterService {
  async printNetwork(ip, zpl) {
    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      socket.connect(9100, ip, () => {
        socket.write(zpl, () => {
          socket.end();
          resolve("Printed on network printer");
        });
      });
      socket.on("error", (err) => reject(err));
    });
  }

  async printUSB(printerName, zpl) {
    return new Promise(async (resolve, reject) => {
      try {
        // Lazy-load optional 'printer' module to avoid hard dependency
        const printerModule = await import("printer").catch((e) => {
          throw new Error(
            "USB printing requires the optional 'printer' module, which is not installed or failed to build. " +
              "Please install the 'printer' package with compatible Node.js tooling, or use type=\"network\".\n" +
              `Original error: ${e.message}`
          );
        });

        const printer = printerModule.default ?? printerModule;

        printer.printDirect({
          data: zpl,
          printer: printerName,
          type: "RAW",
          success: () => resolve("Printed on USB printer"),
          error: (err) => reject(err),
        });
      } catch (err) {
        reject(err);
      }
    });
  }
}

// ✅ export default
export default new PrinterService();
