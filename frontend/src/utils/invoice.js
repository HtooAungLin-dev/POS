import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency, formatPaymentMethod } from "./utilitys";

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const generateInvoicePDF = async (invoiceData, companyInfo = {}) => {
  try {
    const doc = new jsPDF("p", "mm", "a4");
    const pageHeight =
      doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
    const pageWidth =
      doc.internal.pageSize.width || doc.internal.pageSize.getWidth();

    let yPos = 20;

    const primaryColor = [29, 78, 216]; // Cobalt Blue
    const textColor = [15, 23, 42];
    const lightGray = [248, 250, 252];

    const shopName = companyInfo?.name || "POS Master Retail";
    const shopTagline = companyInfo?.tagline || "Point of Sale & Inventory";
    const shopTaxId = companyInfo?.gstin || "";
    const shopAddress = companyInfo?.address || "";
    const shopEmail = companyInfo?.email || "";
    const shopPhone = companyInfo?.phone || "";
    const shopWebsite = companyInfo?.website || "";

    const customer = invoiceData?.customer_details || {
      name: invoiceData?.customer_name || "Walk-in Customer",
      address: "",
      email: "",
      phone: "",
    };

    const addHeader = () => {
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, pageWidth, 48, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("TAX INVOICE / CASH RECEIPT", 14, 12);

      doc.setFontSize(20);
      doc.text(shopName, 14, 24);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      if (shopTagline) doc.text(shopTagline, 14, 31);
      if (shopTaxId) doc.text(`Tax ID: ${shopTaxId}`, 14, 38);

      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text(`Invoice #: ${invoiceData.sale_number}`, pageWidth - 14, 16, {
        align: "right",
      });

      doc.setFontSize(9.5);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Date: ${formatDate(invoiceData.sale_date)}`,
        pageWidth - 14,
        23,
        { align: "right" }
      );

      const statusText = String(invoiceData.payment_status || "PAID").toUpperCase();
      const statusWidth = Math.max(22, doc.getTextWidth(statusText) + 8);
      let statusColor = [217, 119, 6];
      if (statusText === "PAID") statusColor = [5, 150, 105];
      if (statusText === "CANCELLED" || statusText === "OVERDUE") statusColor = [220, 38, 38];

      doc.setFillColor(...statusColor);
      doc.roundedRect(pageWidth - 14 - statusWidth, 28, statusWidth, 8, 2, 2, "F");
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(statusText, pageWidth - 14 - statusWidth / 2, 33.5, {
        align: "center",
      });
    };

    addHeader();
    yPos = 58;

    doc.setFillColor(...lightGray);
    doc.rect(14, yPos - 6, pageWidth - 28, 44, "F");

    doc.setTextColor(...textColor);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("SOLD BY", 18, yPos);
    doc.setFontSize(11);
    doc.text(shopName, 18, yPos + 6);

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    const companyAddressLines = String(shopAddress || "Myanmar").split("\n").slice(0, 3);
    companyAddressLines.forEach((line, index) => {
      doc.text(line, 18, yPos + 12 + index * 4);
    });
    if (shopEmail) doc.text(`Email: ${shopEmail}`, 18, yPos + 26);
    if (shopPhone) doc.text(`Phone: ${shopPhone}`, 18, yPos + 31);

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("BILL TO", pageWidth / 2 + 6, yPos);
    doc.setFontSize(11);
    doc.text(customer.name || "Walk-in Customer", pageWidth / 2 + 6, yPos + 6);

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    const customerAddressLines = String(customer.address || "Retail Counter")
      .split("\n")
      .slice(0, 3);
    customerAddressLines.forEach((line, index) => {
      doc.text(line, pageWidth / 2 + 6, yPos + 12 + index * 4);
    });
    if (customer.email) doc.text(`Email: ${customer.email}`, pageWidth / 2 + 6, yPos + 26);
    if (customer.phone) doc.text(`Phone: ${customer.phone}`, pageWidth / 2 + 6, yPos + 31);

    yPos += 46;

    const tableColumns = [
      { header: "#", dataKey: "slno" },
      { header: "Item", dataKey: "description" },
      { header: "SKU", dataKey: "sku" },
      { header: "Qty", dataKey: "quantity" },
      { header: "Unit Price", dataKey: "unitPrice" },
      { header: "Disc %", dataKey: "discount" },
      { header: "Tax", dataKey: "taxAmount" },
      { header: "Line Total", dataKey: "totalAmount" },
    ];

    const tableRows = (invoiceData.items || []).map((item, index) => {
      const qty = Number(item.quantity || 0);
      const unitPrice = Number(item.unit_price || 0);
      const discPct = Number(item.discount_percent || 0);
      const taxRate = Number(item.tax_rate || 0);
      const afterDisc = qty * unitPrice * (1 - discPct / 100);
      const computedTax = afterDisc * (taxRate / 100);

      return {
        slno: index + 1,
        description: item.product_name || "Item",
        sku: item.product_sku || "-",
        quantity: String(qty),
        unitPrice: formatCurrency(unitPrice),
        discount: `${discPct}%`,
        taxAmount: formatCurrency(computedTax),
        totalAmount: formatCurrency(item.line_total),
      };
    });

    autoTable(doc, {
      startY: yPos,
      columns: tableColumns,
      body: tableRows,
      margin: { left: 14, right: 14 },
      theme: "grid",
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontSize: 8.5,
      },
      bodyStyles: { fontSize: 8.5, textColor: textColor },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 46, halign: "left" },
        2: { cellWidth: 26, halign: "left" },
        3: { cellWidth: 12, halign: "right" },
        4: { cellWidth: 24, halign: "right" },
        5: { cellWidth: 14, halign: "right" },
        6: { cellWidth: 22, halign: "right" },
        7: { cellWidth: 28, halign: "right" },
      },
    });

    const finalY = doc.lastAutoTable.finalY + 12;
    doc.setFillColor(...lightGray);
    doc.rect(114, finalY - 4, 82, 48, "F");

    const summaryItems = [
      { label: "Subtotal:", value: formatCurrency(invoiceData.subtotal) },
      { label: "Discount:", value: `-${formatCurrency(invoiceData.discount_amount)}` },
      { label: "Commercial Tax:", value: formatCurrency(invoiceData.tax_amount) },
      { label: "Total (MMK):", value: formatCurrency(invoiceData.total_amount), bold: true },
      { label: "Paid:", value: formatCurrency(invoiceData.paid_amount) },
      {
        label: "Balance Due:",
        value: formatCurrency(invoiceData.balance_due),
        bold: true,
        color: Number(invoiceData.balance_due) > 0 ? [220, 38, 38] : [5, 150, 105],
      },
    ];

    summaryItems.forEach((item, i) => {
      const y = finalY + 3 + i * 7;
      doc.setFont("helvetica", item.bold ? "bold" : "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(...textColor);
      doc.text(item.label, 118, y);
      if (item.color) doc.setTextColor(...item.color);
      doc.text(item.value, 192, y, { align: "right" });
    });

    doc.setTextColor(...textColor);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("Payment Method:", 14, finalY + 3);
    doc.setFont("helvetica", "normal");
    doc.text(formatPaymentMethod(invoiceData.payment_method), 14, finalY + 9);

    doc.setFont("helvetica", "bold");
    doc.text("Cashier / Salesperson:", 14, finalY + 19);
    doc.setFont("helvetica", "normal");
    doc.text(invoiceData.salesperson_name || "Store Staff", 14, finalY + 25);

    if (invoiceData.notes) {
      doc.setFont("helvetica", "bold");
      doc.text("Notes:", 14, finalY + 37);
      doc.setFont("helvetica", "normal");
      const notesLines = doc.splitTextToSize(String(invoiceData.notes), 92);
      doc.text(notesLines, 14, finalY + 43);
    }

    doc.setFillColor(...primaryColor);
    doc.rect(0, pageHeight - 16, pageWidth, 16, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8.5);
    doc.text("Thank you for your business!", 14, pageHeight - 6.5);
    const footerContact = [shopEmail, shopPhone, shopWebsite].filter(Boolean).join("  |  ");
    if (footerContact) {
      doc.text(footerContact, pageWidth - 14, pageHeight - 6.5, { align: "right" });
    }

    doc.save(`Invoice_${invoiceData.sale_number}.pdf`);
    return true;
  } catch (error) {
    console.error("Error generating PDF:", error);
    return false;
  }
};

export { generateInvoicePDF };
export default generateInvoicePDF;
