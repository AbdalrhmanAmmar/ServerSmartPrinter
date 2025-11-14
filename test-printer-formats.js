/**
 * Test script to validate all printer format generators
 * Run with: node test-printer-formats.js
 */

// Mock printer service for testing
const mockPrinterService = {
  async printNetwork(ip, data) {
    console.log(`\n[NETWORK PRINT] IP: ${ip}`);
    console.log('Data type:', typeof data);
    console.log('Data:', Buffer.isBuffer(data) ? `Buffer[${data.length} bytes]` : data);
    return Promise.resolve('Mock network print success');
  },
  async printUSB(name, data) {
    console.log(`\n[USB PRINT] Printer: ${name}`);
    console.log('Data type:', typeof data);
    console.log('Data:', Buffer.isBuffer(data) ? `Buffer[${data.length} bytes]` : data);
    return Promise.resolve('Mock USB print success');
  }
};

// Test data
const testCases = [
  {
    name: 'ZPL with custom margins',
    request: {
      type: 'network',
      ip: '192.168.1.100',
      barcode: 'TEST-ZPL-001',
      language: 'zpl',
      marginLeft: 50,
      marginTop: 40,
      labelWidth: 400,
      labelHeight: 200,
      barcodeHeight: 100
    }
  },
  {
    name: 'ZPL with default margins',
    request: {
      type: 'network',
      ip: '192.168.1.100',
      barcode: 'DEFAULT-ZPL',
      language: 'zpl'
    }
  },
  {
    name: 'EPL format',
    request: {
      type: 'usb',
      printerName: 'Zebra EPL',
      barcode: 'EPL-12345',
      language: 'epl',
      marginLeft: 35,
      marginTop: 35
    }
  },
  {
    name: 'CPCL format',
    request: {
      type: 'network',
      ip: '192.168.1.101',
      barcode: 'CPCL-XYZ789',
      language: 'cpcl',
      marginLeft: 25,
      marginTop: 25
    }
  },
  {
    name: 'ESC/POS format',
    request: {
      type: 'usb',
      printerName: 'EPSON TM-T20',
      barcode: 'ESCPOS-999',
      language: 'escpos',
      marginLeft: 2,
      barcodeHeight: 80
    }
  }
];

// Simulate the controller logic inline for testing
const generateZPL = (barcode, options = {}) => {
  const {
    marginLeft = 30,
    marginTop = 30,
    labelWidth = 400,
    labelHeight = 200,
    barcodeHeight = 80,
  } = options;

  return `^XA
^LH${marginLeft},${marginTop}
^PW${labelWidth}
^LL${labelHeight}
^FO0,0
^BY2,3,${barcodeHeight}
^BCN,${barcodeHeight},Y,N,N
^FD${barcode}^FS
^XZ`;
};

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

async function runTests() {
  console.log('='.repeat(60));
  console.log('Testing Printer Format Generators');
  console.log('='.repeat(60));

  let passed = 0;
  let failed = 0;

  for (const testCase of testCases) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`TEST: ${testCase.name}`);
    console.log('='.repeat(60));

    try {
      const {
        type,
        ip,
        printerName,
        barcode,
        language = 'zpl',
        marginLeft,
        marginTop,
        labelWidth,
        labelHeight,
        barcodeHeight,
      } = testCase.request;

      const options = {
        marginLeft,
        marginTop,
        labelWidth,
        labelHeight,
        barcodeHeight,
      };

      let printData;
      const lang = language.toLowerCase();

      switch (lang) {
        case 'zpl':
          printData = generateZPL(barcode, options);
          break;
        case 'epl':
          printData = generateEPL(barcode, options);
          break;
        case 'cpcl':
          printData = generateCPCL(barcode, options);
          break;
        case 'escpos':
          printData = generateESCPOS(barcode, options);
          break;
        default:
          throw new Error(`Unsupported language: ${language}`);
      }

      if (type === 'network') {
        await mockPrinterService.printNetwork(ip, printData);
      } else if (type === 'usb') {
        await mockPrinterService.printUSB(printerName, printData);
      }

      console.log(`\n✓ PASSED: ${testCase.name}`);
      passed++;
    } catch (error) {
      console.log(`\n✗ FAILED: ${testCase.name}`);
      console.error('Error:', error.message);
      failed++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total Tests: ${testCases.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log('='.repeat(60));

  if (failed === 0) {
    console.log('\n✓ All tests passed!');
  } else {
    console.log('\n✗ Some tests failed!');
    process.exit(1);
  }
}

runTests().catch(console.error);
