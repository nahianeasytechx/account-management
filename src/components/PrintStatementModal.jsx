import React, { useState, useMemo, useRef } from "react";
import { X, Download, Printer, Calendar } from "lucide-react";

const PrintStatementModal = ({
  isOpen,
  onClose,
  transactions,
  accountName,
  accountId,
}) => {
  const [statementType, setStatementType] = useState("all");
  const [filterMode, setFilterMode] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const printRef = useRef();

  const getCurrentMonth = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  };

  const filteredTransactions = useMemo(() => {
    if (!transactions || !Array.isArray(transactions)) return [];

    let filtered = transactions.filter((t) => {
      if (accountId !== "all" && t.accountId !== accountId) return false;
      return true;
    });

    if (statementType !== "all") {
      filtered = filtered.filter((t) => t.type === statementType);
    }

    if (filterMode === "dateRange" && (dateFrom || dateTo)) {
      filtered = filtered.filter((t) => {
        const transactionDate = new Date(t.date);
        transactionDate.setHours(0, 0, 0, 0);
        let matchesFrom = true;
        let matchesTo = true;
        if (dateFrom) {
          const fromDate = new Date(dateFrom);
          fromDate.setHours(0, 0, 0, 0);
          matchesFrom = transactionDate >= fromDate;
        }
        if (dateTo) {
          const toDate = new Date(dateTo);
          toDate.setHours(23, 59, 59, 999);
          matchesTo = transactionDate <= toDate;
        }
        return matchesFrom && matchesTo;
      });
    } else if (filterMode === "monthly" && selectedMonth) {
      filtered = filtered.filter((t) => {
        const transactionDate = new Date(t.date);
        const transactionMonth = `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, "0")}`;
        return transactionMonth === selectedMonth;
      });
    }

    return filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [transactions, accountId, statementType, filterMode, dateFrom, dateTo, selectedMonth]);

  const summary = useMemo(() => {
    const totalIn = filteredTransactions
      .filter((t) => t.type === "in")
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
    const totalOut = filteredTransactions
      .filter((t) => t.type === "out")
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
    return {
      totalIn,
      totalOut,
      netBalance: totalIn - totalOut,
      inCount: filteredTransactions.filter((t) => t.type === "in").length,
      outCount: filteredTransactions.filter((t) => t.type === "out").length,
      totalCount: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount) => {
    return amount.toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getStatementTitle = () => {
    let title = "Transaction Statement";
    if (statementType === "in") title = "Cash In Statement";
    else if (statementType === "out") title = "Cash Out Statement";
    if (filterMode === "monthly" && selectedMonth) {
      const [year, month] = selectedMonth.split("-");
      const monthName = new Date(year, parseInt(month) - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
      title += ` - ${monthName}`;
    } else if (filterMode === "dateRange" && (dateFrom || dateTo)) {
      if (dateFrom && dateTo) title += ` (${formatDate(dateFrom)} - ${formatDate(dateTo)})`;
      else if (dateFrom) title += ` (From ${formatDate(dateFrom)})`;
      else title += ` (Until ${formatDate(dateTo)})`;
    }
    return title;
  };

  const getPeriodText = () => {
    if (filterMode === "monthly" && selectedMonth) {
      const [year, month] = selectedMonth.split("-");
      return new Date(year, parseInt(month) - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } else if (filterMode === "dateRange" && (dateFrom || dateTo)) {
      if (dateFrom && dateTo) return `${formatDate(dateFrom)} - ${formatDate(dateTo)}`;
      else if (dateFrom) return `From ${formatDate(dateFrom)}`;
      else return `Until ${formatDate(dateTo)}`;
    }
    return "All Time";
  };

  const handlePrint = () => {
    const printContent = printRef.current.cloneNode(true);
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((tag) => tag.outerHTML)
      .join("");
    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Statement</title>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          ${styles}
          <style>
            @media print {
              body { margin: 0; padding: 20px; font-size: 12px; }
              @page { margin: 15mm; size: A4; }
              table { page-break-inside: auto; }
              tr { page-break-inside: avoid; }
              thead { display: table-header-group; }
              tfoot { display: table-footer-group; }
            }
          </style>
        </head>
        <body class="bg-white">
          <div class="print-content p-4">${printContent.innerHTML}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => { printWindow.print(); };
  };

  if (!isOpen) return null;

  // Determine how many summary cards to show
  const cardCount =
    statementType === "all" ? 4 :
    statementType === "in" ? 2 :
    2;

  return (
    <>
      <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">

          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-800">Print Transaction Statement</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X size={24} />
            </button>
          </div>

          {/* Filters */}
          <div className="p-4 border-b border-gray-200 space-y-4 bg-gray-50">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Statement Type</label>
              <div className="flex gap-2 flex-wrap">
                {["all", "in", "out"].map((type) => (
                  <button
                    key={type}
                    onClick={() => setStatementType(type)}
                    className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                      statementType === type
                        ? type === "all" ? "bg-blue-600 text-white"
                          : type === "in" ? "bg-green-600 text-white"
                          : "bg-red-600 text-white"
                        : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {type === "all" ? "All Transactions" : type === "in" ? "Cash In Only" : "Cash Out Only"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date Filter</label>
              <div className="flex gap-2 flex-wrap">
                {["all", "monthly", "dateRange"].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setFilterMode(mode);
                      if (mode === "monthly" && !selectedMonth) setSelectedMonth(getCurrentMonth());
                    }}
                    className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                      filterMode === mode
                        ? "bg-gray-800 text-white"
                        : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {mode === "all" ? "All Time" : mode === "monthly" ? "Monthly" : "Date Range"}
                  </button>
                ))}
              </div>
            </div>

            {filterMode === "monthly" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Month</label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {filterMode === "dateRange" && (
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Preview */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="print-content" ref={printRef}>

              {/* Header */}
              <div className="border-b-4 border-gray-900 pb-6 mb-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <p className="text-xs text-gray-600 uppercase tracking-wide">Easy Ledger cash book statement</p>
                    <h1 className="text-3xl font-bold text-gray-900 mb-1 tracking-tight">CASH BOOK</h1>
                    <p className="text-sm text-gray-600 uppercase tracking-wide">Account Statement</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Statement Date</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>

                <div className="bg-gray-50 border border-gray-300 rounded p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Account Name</p>
                      <p className="text-sm font-semibold text-gray-900">{accountName || "All Accounts"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Statement Period</p>
                      <p className="text-sm font-semibold text-gray-900">{getPeriodText()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Statement Type</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {statementType === "all" ? "Complete Statement" : statementType === "in" ? "Credit Only" : "Debit Only"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Transactions</p>
                      <p className="text-sm font-semibold text-gray-900">{summary.totalCount}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── FIXED SUMMARY SECTION ── */}
              <div className="mb-6 bg-gradient-to-r from-gray-50 to-gray-100 border-l-4 border-blue-600 p-5">
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
                  Account Summary
                </h4>

                {/* Responsive grid: 2 cols on small, up to 4 on large */}
                <div className={`grid gap-3 ${
                  cardCount === 4
                    ? "grid-cols-2 xl:grid-cols-4"
                    : "grid-cols-2"
                }`}>

                  {/* Total Credits */}
                  {(statementType === "all" || statementType === "in") && (
                    <div className="bg-white p-3 rounded border border-gray-200 min-w-0 overflow-hidden">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1 truncate">
                        Total Credits
                      </p>
                      {/* Amount: breaks at word boundary, shrinks font if needed */}
                      <p
                        className="font-bold text-green-700 leading-tight break-all"
                        style={{ fontSize: "clamp(0.75rem, 2vw, 1.125rem)" }}
                      >
                        ৳{formatAmount(summary.totalIn)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {summary.inCount} transaction{summary.inCount !== 1 ? "s" : ""}
                      </p>
                    </div>
                  )}

                  {/* Total Debits */}
                  {(statementType === "all" || statementType === "out") && (
                    <div className="bg-white p-3 rounded border border-gray-200 min-w-0 overflow-hidden">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1 truncate">
                        Total Debits
                      </p>
                      <p
                        className="font-bold text-red-700 leading-tight break-all"
                        style={{ fontSize: "clamp(0.75rem, 2vw, 1.125rem)" }}
                      >
                        ৳{formatAmount(summary.totalOut)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {summary.outCount} transaction{summary.outCount !== 1 ? "s" : ""}
                      </p>
                    </div>
                  )}

                  {/* Net Balance — only for "all" */}
                  {statementType === "all" && (
                    <div className="bg-white p-3 rounded border border-gray-200 min-w-0 overflow-hidden">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1 truncate">
                        Net Balance
                      </p>
                      <p
                        className={`font-bold leading-tight break-all ${summary.netBalance >= 0 ? "text-gray-900" : "text-red-700"}`}
                        style={{ fontSize: "clamp(0.75rem, 2vw, 1.125rem)" }}
                      >
                        ৳{formatAmount(summary.netBalance)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {summary.netBalance >= 0 ? "Positive" : "Negative"}
                      </p>
                    </div>
                  )}

                  {/* Total Transactions — always shown */}
                  <div className="bg-white p-3 rounded border border-gray-200 min-w-0 overflow-hidden">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1 truncate">
                      Total Transactions
                    </p>
                    <p
                      className="font-bold text-gray-900 leading-tight"
                      style={{ fontSize: "clamp(0.75rem, 2vw, 1.125rem)" }}
                    >
                      {summary.totalCount}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {statementType === "all" ? "All types" : statementType === "in" ? "Credit only" : "Debit only"}
                    </p>
                  </div>

                </div>
              </div>
              {/* ── END SUMMARY SECTION ── */}

              {/* Transaction Table */}
              <div>
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 pb-2 border-b-2 border-gray-300">
                  Transaction Details
                </h4>

                {filteredTransactions.length > 0 ? (
                  <div className="border border-gray-300 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-800 text-white">
                          <th className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap">Date</th>
                          <th className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                            {statementType === "in" ? "Source" : statementType === "out" ? "Paid To" : "Particulars"}
                          </th>
                          <th className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider">Description</th>
                          {accountId === "all" && (
                            <th className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap">Account</th>
                          )}
                          {statementType !== "out" && (
                            <th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wider whitespace-nowrap">Credit (৳)</th>
                          )}
                          {statementType !== "in" && (
                            <th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wider whitespace-nowrap">Debit (৳)</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTransactions.map((transaction, index) => (
                          <tr
                            key={transaction.id}
                            className={`border-b border-gray-200 ${index % 2 === 0 ? "bg-white" : "bg-gray-50"} hover:bg-blue-50 transition-colors`}
                          >
                            <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap font-mono text-xs">
                              {formatDate(transaction.date)}
                            </td>
                            <td className="px-3 py-2.5 text-gray-900 font-medium">
                              {transaction.type === "in" ? transaction.source || "N/A" : transaction.paidTo || "N/A"}
                            </td>
                            <td className="px-3 py-2.5 text-gray-600">{transaction.description || "-"}</td>
                            {accountId === "all" && (
                              <td className="px-3 py-2.5 text-gray-700">{transaction.accountName || "N/A"}</td>
                            )}
                            {statementType !== "out" && (
                              <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                                {transaction.type === "in" ? (
                                  <span className="text-green-700 font-semibold">
                                    {parseFloat(transaction.amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                ) : (
                                  <span className="text-gray-300">-</span>
                                )}
                              </td>
                            )}
                            {statementType !== "in" && (
                              <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                                {transaction.type === "out" ? (
                                  <span className="text-red-700 font-semibold">
                                    {parseFloat(transaction.amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                ) : (
                                  <span className="text-gray-300">-</span>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}

                        {/* Totals Row */}
                        <tr className="bg-gray-800 text-white font-bold">
                          <td className="px-3 py-3" colSpan={2}></td>
                          {accountId === "all" && <td className="px-3 py-3"></td>}
                          <td className="px-3 py-3 text-right text-xs uppercase tracking-wider">Total:</td>
                          {statementType !== "out" && (
                            <td className="px-3 py-3 text-right font-mono text-base whitespace-nowrap">
                              {formatAmount(summary.totalIn)}
                            </td>
                          )}
                          {statementType !== "in" && (
                            <td className="px-3 py-3 text-right font-mono text-base whitespace-nowrap">
                              {formatAmount(summary.totalOut)}
                            </td>
                          )}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gray-50 border-2 border-dashed border-gray-300 rounded">
                    <p className="text-gray-500 text-sm">No transactions found for the selected criteria.</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-8 pt-4 border-t border-gray-300">
                <p className="text-xs text-gray-500 text-center">
                  This is a computer-generated statement and does not require a signature.
                </p>
                <p className="text-xs text-gray-500 text-center mt-1">
                  For any discrepancies, please contact your account manager.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-200 bg-gray-50">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handlePrint}
              disabled={filteredTransactions.length === 0}
              className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-gray-700 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer size={16} />
              Print
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-content, .print-content * { visibility: visible; }
          .print-content {
            position: static !important;
            width: 100%;
            padding: 20px;
            background: white !important;
          }
          /* Reset backgrounds/borders globally — but NOT color, so specific rules win */
          .print-content * {
            background-color: white !important;
            border-color: black !important;
          }
          /* Default text to black for all regular content */
          .print-content,
          .print-content p,
          .print-content span,
          .print-content td,
          .print-content h1,
          .print-content h2,
          .print-content h3,
          .print-content h4 {
            color: black !important;
          }
          .print-content table {
            border: 2px solid black !important;
            border-collapse: collapse !important;
            page-break-inside: auto;
          }
          .print-content table th,
          .print-content table td {
            border: 1px solid black !important;
            color: black !important;
            background-color: white !important;
          }
          /* Thead: white text on black — must come AFTER the td/th rule */
          .print-content table thead th {
            color: white !important;
            background-color: black !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          /* Totals row */
          .print-content table tbody tr:last-child td {
            color: white !important;
            background-color: black !important;
            font-weight: bold !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          @page { margin: 15mm; size: A4; }
          .print-content tr { page-break-inside: avoid; page-break-after: auto; }
          .print-content thead { display: table-header-group; }
          .print-content tfoot { display: table-footer-group; }
          /* Remove overflow clipping so full table renders */
          .print-content div { overflow: visible !important; }
          body { overflow: visible !important; }
        }
      `}</style>
    </>
  );
};

export default PrintStatementModal;