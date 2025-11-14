// Import the printer service (note: correct relative path and .js extension are required in ESM)
import printerService from "../../service/printer.js";

/**
 * Generate ZPL (Zebra Programming Language) barcode with proper margins
 */
const generateZPL = (barcode, options = {}) => {
  const {
    marginLeft = 30,
    marginTop = 30,
    labelWidth = 400,
    labelHeight = 200,
    barcodeHeight = 80,
    quantity = 1,
  } = options;

  return `^XA
^LH${marginLeft},${marginTop}
^PW${labelWidth}
^LL${labelHeight}
^FO0,0
^BY2,3,${barcodeHeight}
^BCN,${barcodeHeight},Y,N,N
^FD${barcode}^FS
^PQ${quantity}
^XZ`;
};

/**
 * Generate EPL (Eltron Programming Language) barcode with proper margins
 */
const generateEPL = (barcode, options = {}) => {
  const {
    marginLeft = 30,
    marginTop = 30,
    barcodeHeight = 80,
  } = options;

  return `
N
q400
Q200,24
B${marginLeft},${marginTop},0,1C,2,6,${barcodeHeight},B,"${barcode}"
P1
`;
};

/**
 * Generate CPCL (Comtec Printer Control Language) barcode with proper margins
 */
const generateCPCL = (barcode, options = {}) => {
  const {
    marginLeft = 30,
    marginTop = 30,
    labelHeight = 200,
    barcodeHeight = 80,
  } = options;

  return `! 0 200 200 ${labelHeight} 1
BARCODE 128 2 1 ${barcodeHeight} ${marginLeft} ${marginTop} ${barcode}
PRINT
`;
};

/**
 * Generate ESC/POS barcode (for thermal receipt printers)
 */
const generateESCPOS = (barcode, options = {}) => {
  const {
    marginLeft = 2,
    barcodeHeight = 80,
  } = options;

  const ESC = 0x1b;
  const GS = 0x1d;

  const commands = [
    ESC, 0x40,
    ESC, 0x61, marginLeft,
    GS, 0x68, barcodeHeight,
    GS, 0x77, 0x02,
    GS, 0x48, 0x02,
    GS, 0x6b, 0x49, barcode.length,
    ...barcode.split('').map(c => c.charCodeAt(0)),
    0x0a,
    ESC, 0x64, 0x02,
    GS, 0x56, 0x00,
  ];

  return Buffer.from(commands);
};

export const printLabel = async (req, res) => {
  try {
    const {
      type,
      ip,
      printerName,
      barcode,
      language = "zpl",
      marginLeft,
      marginTop,
      labelWidth,
      labelHeight,
      barcodeHeight,
      quantity = 1,
      simulation = false,
    } = req.body;

    if (!barcode) {
      return res.status(400).json({ message: "Barcode data is required" });
    }

    if (!simulation && (!type || (type === "network" && !ip) || (type === "usb" && !printerName))) {
      return res.status(400).json({
        message: "Please provide type and either ip (for network) or printerName (for usb)"
      });
    }

    const options = {
      marginLeft,
      marginTop,
      labelWidth,
      labelHeight,
      barcodeHeight,
      quantity,
    };

    let printData;
    const lang = language.toLowerCase();

    switch (lang) {
      case "zpl":
        printData = generateZPL(barcode, options);
        break;
      case "epl":
        printData = generateEPL(barcode, options);
        break;
      case "cpcl":
        printData = generateCPCL(barcode, options);
        break;
      case "escpos":
        printData = generateESCPOS(barcode, options);
        break;
      default:
        return res.status(400).json({
          message: `Unsupported printer language: ${language}. Supported: zpl, epl, cpcl, escpos`
        });
    }

    if (simulation) {
      return res.json({
        message: "Simulation Mode - No printer connected",
        simulation: true,
        language: lang,
        barcode: barcode,
        margins: {
          left: options.marginLeft || 30,
          top: options.marginTop || 30
        },
        dimensions: {
          labelWidth: options.labelWidth || 400,
          labelHeight: options.labelHeight || 200,
          barcodeHeight: options.barcodeHeight || 80
        },
        generatedCode: Buffer.isBuffer(printData)
          ? `[Binary ESC/POS data - ${printData.length} bytes]`
          : printData,
        preview: {
          barcodeText: barcode,
          format: lang.toUpperCase()
        }
      });
    }

    if (type === "network") {
      await printerService.printNetwork(ip, printData);
    } else if (type === "usb") {
      await printerService.printUSB(printerName, printData);
    }

    res.json({
      message: "Label Printed Successfully",
      language: lang,
      margins: { left: options.marginLeft, top: options.marginTop }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
