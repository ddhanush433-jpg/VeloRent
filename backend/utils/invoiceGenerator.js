const fs = require('fs');
const os = require('os');
const path = require('path');
const PDFDocument = require('pdfkit');

const INVOICES_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'metrodrive-invoices')
  : path.join(__dirname, '..', 'invoices');

const formatCurrency = (amount) => {
  return `Rs. ${Number(amount || 0).toLocaleString('en-IN')}.00`;
};

const formatDateStr = (dateValue) => {
  if (!dateValue) return '—';
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const generateInvoiceNumber = (bookingId) => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = String(bookingId).slice(-5).toUpperCase();
  return `INV-${y}${m}${d}-${suffix}`;
};

const generateInvoicePdf = (booking) => {
  return new Promise((resolve, reject) => {
    try {
      if (!fs.existsSync(INVOICES_DIR)) {
        fs.mkdirSync(INVOICES_DIR, { recursive: true });
      }

      const invoiceNum = booking.invoiceNumber || generateInvoiceNumber(booking._id);
      const fileName = `${invoiceNum}.pdf`;
      const fullPath = path.join(INVOICES_DIR, fileName);

      const doc = new PDFDocument({ size: 'A4', margin: 48 });
      const writeStream = fs.createWriteStream(fullPath);

      doc.pipe(writeStream);

      // Brand Header Bar
      doc.rect(0, 0, doc.page.width, 96).fill('#0F172A');
      doc.rect(0, 96, doc.page.width, 4).fill('#2563EB');

      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(22)
        .text('MetroDrive', 48, 30);

      doc
        .fillColor('#94A3B8')
        .font('Helvetica')
        .fontSize(9.5)
        .text('Commercial Vehicle Rental Platform · Bengaluru', 48, 57);

      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('RENTAL INVOICE', 340, 32, { align: 'right', width: 207 });

      doc
        .fillColor('#BFDBFE')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`Invoice No: ${invoiceNum}`, 340, 55, { align: 'right', width: 207 });

      // Invoice Meta Strip
      const metaY = 122;
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('BOOKING REFERENCE', 48, metaY)
        .text('ISSUE DATE', 225, metaY)
        .text('STATUS', 390, metaY);

      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(10)
        .text(String(booking._id).slice(-10).toUpperCase(), 48, metaY + 14)
        .text(formatDateStr(booking.confirmedAt || new Date()), 225, metaY + 14);

      doc
        .fillColor('#065F46')
        .font('Helvetica-Bold')
        .text(String(booking.status || 'CONFIRMED').toUpperCase(), 390, metaY + 14);

      // Divider
      doc.moveTo(48, 162).lineTo(547, 162).strokeColor('#E2E8F0').lineWidth(1).stroke();

      // Two-Column Customer & Vehicle/Owner Block
      const colY = 180;
      const customer = booking.user || {};
      const vehicle = booking.vehicle || {};
      const owner = booking.owner || {};

      doc.fillColor('#2563EB').font('Helvetica-Bold').fontSize(9.5).text('BILLED TO (CUSTOMER)', 48, colY);
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(11.5)
        .text(customer.name || 'Customer', 48, colY + 18);

      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`Email: ${customer.email || '—'}`, 48, colY + 36)
        .text(`Phone: ${customer.phone || '—'}`, 48, colY + 51)
        .text(`College / Org: ${customer.collegeName || '—'}`, 48, colY + 66)
        .text(`USN / ID: ${customer.usn || '—'}`, 48, colY + 81);

      doc.fillColor('#2563EB').font('Helvetica-Bold').fontSize(9.5).text('VEHICLE & OWNER DETAILS', 310, colY);
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(11.5)
        .text(vehicle.name || 'Rental Vehicle', 310, colY + 18);

      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text(
          `${vehicle.brand || ''} · ${String(vehicle.category || '').toUpperCase()} · ${vehicle.modelYear || ''}`,
          310,
          colY + 36
        )
        .text(`Reg. Number: ${vehicle.registrationNumber || '—'}`, 310, colY + 51)
        .text(`Pickup Hub: ${booking.pickupLocation || vehicle.location || '—'}`, 310, colY + 66)
        .text(`Owner: ${owner.name || 'MetroDrive Partner'} (${owner.phone || '—'})`, 310, colY + 81);

      // Rental Dates Box
      const datesBoxY = 292;
      doc.roundedRect(48, datesBoxY, 499, 54, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
      doc
        .fillColor('#64748B')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('PICKUP DATE', 64, datesBoxY + 12)
        .text('RETURN DATE', 235, datesBoxY + 12)
        .text('RENTAL DURATION', 410, datesBoxY + 12);

      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(formatDateStr(booking.pickupDate), 64, datesBoxY + 28)
        .text(formatDateStr(booking.returnDate), 235, datesBoxY + 28)
        .text(`${booking.totalDays} ${booking.totalDays === 1 ? 'Day' : 'Days'}`, 410, datesBoxY + 28);

      // Line Items Table
      const tableY = 370;
      doc.rect(48, tableY, 499, 28).fill('#0F172A');
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('DESCRIPTION', 62, tableY + 9)
        .text('DAILY RATE', 280, tableY + 9, { width: 80, align: 'right' })
        .text('DAYS', 375, tableY + 9, { width: 50, align: 'right' })
        .text('AMOUNT', 440, tableY + 9, { width: 93, align: 'right' });

      // Row 1: Vehicle Rental
      const row1Y = tableY + 28;
      doc.rect(48, row1Y, 499, 42).fillAndStroke('#FFFFFF', '#E2E8F0');
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`${vehicle.name || 'Vehicle'} Rental`, 62, row1Y + 10);
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(8.5)
        .text(
          `${formatDateStr(booking.pickupDate)} to ${formatDateStr(booking.returnDate)}`,
          62,
          row1Y + 25
        );

      doc
        .fillColor('#0F172A')
        .font('Helvetica')
        .fontSize(10)
        .text(formatCurrency(booking.pricePerDay), 280, row1Y + 14, { width: 80, align: 'right' })
        .text(String(booking.totalDays), 375, row1Y + 14, { width: 50, align: 'right' })
        .font('Helvetica-Bold')
        .text(formatCurrency(booking.totalPrice), 440, row1Y + 14, { width: 93, align: 'right' });

      // Row 2: Insurance & Service
      const row2Y = row1Y + 42;
      doc.rect(48, row2Y, 499, 34).fillAndStroke('#FFFFFF', '#E2E8F0');
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text('Standard Insurance, Roadside Assistance & Booking Fee', 62, row2Y + 11)
        .text('Included', 440, row2Y + 11, { width: 93, align: 'right' });

      // Totals Section
      const totalBoxY = row2Y + 52;
      doc.roundedRect(310, totalBoxY, 237, 74, 6).fillAndStroke('#EFF6FF', '#BFDBFE');
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text('Subtotal', 326, totalBoxY + 14)
        .text(formatCurrency(booking.totalPrice), 430, totalBoxY + 14, { width: 102, align: 'right' });

      doc.moveTo(326, totalBoxY + 36).lineTo(532, totalBoxY + 36).strokeColor('#BFDBFE').stroke();

      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('Total Amount', 326, totalBoxY + 46)
        .fillColor('#1D4ED8')
        .text(formatCurrency(booking.totalPrice), 420, totalBoxY + 46, { width: 112, align: 'right' });

      // Notes & Verification Stamp
      const notesY = totalBoxY + 98;
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('RENTAL NOTES & TERMS', 48, notesY);
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(8.8)
        .text(
          `Customer Notes: ${booking.notes || 'None provided.'}`,
          48,
          notesY + 16,
          { width: 499 }
        )
        .text(
          '1. Please carry a valid government ID / driving license and college ID at the pickup hub.',
          48,
          notesY + 34,
          { width: 499 }
        )
        .text(
          '2. This invoice was automatically generated upon confirmation by the vehicle owner/driver.',
          48,
          notesY + 48,
          { width: 499 }
        );

      // Footer
      doc.moveTo(48, 760).lineTo(547, 760).strokeColor('#E2E8F0').stroke();
      doc
        .fillColor('#94A3B8')
        .font('Helvetica')
        .fontSize(8.5)
        .text(
          `MetroDrive Rentals · Automated Invoice ${invoiceNum} · support@metrodrive.com`,
          48,
          772,
          { align: 'center', width: 499 }
        );

      doc.end();

      writeStream.on('finish', () => {
        resolve({ invoiceNumber: invoiceNum, filePath: fullPath, fileName });
      });
      writeStream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generateInvoiceNumber, generateInvoicePdf, INVOICES_DIR };
