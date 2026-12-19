
document.addEventListener("DOMContentLoaded", function () {

  // ==================================
  // 1. CONNECT SUNNY DASHBOARD
  // ==================================

  const input = document.getElementById("commandInput");
  const button = document.getElementById("sendButton");
  const response = document.getElementById("responseBox");

  if (!input || !button || !response) {
    console.error("SUNNY: Missing command elements.", {
      input: !!input,
      button: !!button,
      response: !!response
    });
    return;
  }

  // ==================================
  // 2. FINANCE AGENT V1
  // ==================================

  const financeStorageKey = "sunny_finance_transactions_v1";

  const financeAmount = document.getElementById("financeAmount");
  const financeCategory = document.getElementById("financeCategory");
  const financeType = document.getElementById("financeType");
  const saveTransactionButton = document.getElementById("saveTransaction");
  const resetFinanceButton = document.getElementById("resetFinance");

  let transactions = [];

  try {
    transactions = JSON.parse(
      localStorage.getItem(financeStorageKey) || "[]"
    );

    if (!Array.isArray(transactions)) {
      transactions = [];
    }
  } catch (error) {
    console.error("SUNNY storage error:", error);
    transactions = [];
  }

  // ==================================
  // 3. FINANCE FUNCTIONS
  // ==================================

  function saveFinanceData() {
    try {
      localStorage.setItem(
        financeStorageKey,
        JSON.stringify(transactions)
      );
      return true;
    } catch (error) {
      console.error("SUNNY could not save finance data:", error);
      return false;
    }
  }

  /**
   * @param {number} amount
   * @returns {string}
   */
  function formatMoney(amount = 0) {
    return Number(amount).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    });
  }

  function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  /**
   * @param {"income"|"expense"} type
   * @param {number} amount
   * @param {string} category
   */
  function addTransaction(type, amount = 0, category = "") {

    if (type !== "income" && type !== "expense") {
      throw new Error("Invalid transaction type.");
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Amount must be greater than zero.");
    }

    const transaction = {
      id: Date.now().toString() + Math.random().toString(16).slice(2),
      type: type,
      amount: Number(amount),
      category: category,
      date: getLocalDateKey()
    };

    transactions.push(transaction);

    if (!saveFinanceData()) {
      transactions.pop();
      throw new Error("Could not save transaction.");
    }

    renderFinanceDashboard();

    return transaction;
  }

  // ==================================
  // 4. UPDATE FINANCE DASHBOARD
  // ==================================

  function renderFinanceDashboard() {

    const totalIncome = transactions
      .filter(item => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const totalExpenses = transactions
      .filter(item => item.type === "expense")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const balance = totalIncome - totalExpenses;

    const incomeElement = document.getElementById("totalIncome");
    const expenseElement = document.getElementById("totalExpenses");
    const balanceElement = document.getElementById("availableBalance");
    const history = document.getElementById("transactionHistory");

    if (incomeElement) {
      incomeElement.textContent = formatMoney(totalIncome);
    }

    if (expenseElement) {
      expenseElement.textContent = formatMoney(totalExpenses);
    }

    if (balanceElement) {
      balanceElement.textContent = formatMoney(balance);
    }

    if (!history) {
      console.warn("SUNNY: Transaction history element is missing.");
      return;
    }

    history.replaceChildren();

    if (transactions.length === 0) {
      history.textContent = "No transactions yet.";
      return;
    }

    transactions.slice().reverse().forEach(item => {

      const entry = document.createElement("div");
      entry.className = "transaction-item";

      const sign = item.type === "income" ? "+" : "-";

      entry.textContent =
        `${item.category} | ${item.date} | ${sign}${formatMoney(item.amount)}`;

      history.appendChild(entry);
    });
  }

  // ==================================
  // 5. FINANCE FORM BUTTON
  // ==================================

  if (saveTransactionButton) {

    saveTransactionButton.addEventListener("click", function () {

      const amount = Number(financeAmount.value);
      const category = financeCategory.value.trim();
      const type = financeType.value;

      if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount greater than zero.");
        return;
      }

      if (!category) {
        alert("Please enter a category.");
        return;
      }

      try {

        addTransaction(type, amount, category);

        financeAmount.value = "";
        financeCategory.value = "";

        response.textContent =
          `SUNNY: ${type} of ${formatMoney(amount)} recorded under ${category}.`;

      } catch (error) {
        response.textContent = "SUNNY: " + error.message;
      }
    });
  }

  
  // ==================================
  // RESET FINANCE DATA
  // ==================================

  if (resetFinanceButton) {

    resetFinanceButton.addEventListener("click", function () {

      const confirmed = confirm(
        "Are you sure? This will permanently delete all finance transactions."
      );

      if (!confirmed) return;

      const previousTransactions = transactions.slice();

      transactions = [];

      try {

        localStorage.removeItem(financeStorageKey);

        renderFinanceDashboard();

        response.textContent =
          "SUNNY: All finance data has been reset successfully.";

      } catch (error) {

        transactions = previousTransactions;
        saveFinanceData();
        renderFinanceDashboard();

        response.textContent =
          "SUNNY: Reset failed. Previous data restored.";

        console.error("SUNNY reset error:", error);
      }

    });

  } else {
    console.warn("SUNNY: Reset button not found in HTML.");
  }

  
  // ==================================
  // 6. FINANCE COMMAND HANDLER
  // ==================================

  /**
   * @param {string} message
   * @returns {string|null}
   */
  function handleFinanceCommand(message) {

    const text = String(message).toLowerCase().trim();

    // RESET FINANCE
    if (/^(reset all financial data|reset finance|clear all transactions|delete finance records)$/.test(text)) {

      const confirmed = confirm(
        "Are you sure you want to delete all finance data?"
      );

      if (!confirmed) {
        return "SUNNY: Finance reset cancelled.";
      }

      const previousTransactions = transactions.slice();
      transactions = [];

      if (!saveFinanceData()) {
        transactions = previousTransactions;
        renderFinanceDashboard();
        return "SUNNY: Reset failed. Previous data restored.";
      }

      renderFinanceDashboard();
      return "SUNNY: All finance data has been reset.";
    }

    // RECORD INCOME OR EXPENSE
    const match = text.match(
      /^(?:(?:add|record|save)\s+)?(income|earning|earnings|kamai|expense|expenses|kharcha|kharch)\s+(\d+(?:\.\d{1,2})?)(?:\s+(?:for|on|in)\s+)?(.*)$/
    );

    if (match) {

      const type = [
        "income", "earning", "earnings", "kamai"
      ].includes(match[1]) ? "income" : "expense";

      const amount = Number(match[2]);
      const category = match[3].trim() || "Uncategorized";

      try {
        addTransaction(type, amount, category);

        return `SUNNY: ${type} of ${formatMoney(amount)} recorded under ${category}.`;

      } catch (error) {
        return "SUNNY: " + error.message;
      }
    }

    // TOTALS
    const totalIncome = transactions
      .filter(item => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const totalExpenses = transactions
      .filter(item => item.type === "expense")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const balance = totalIncome - totalExpenses;

    // BALANCE
    if (
      text.includes("balance") ||
      text.includes("available money") ||
      text.includes("kitna paisa")
    ) {
      return `SUNNY: Available balance is ${formatMoney(balance)}.`;
    }

    // DAILY REPORT
    if (
      text.includes("daily report") ||
      text.includes("today report") ||
      text.includes("today's report") ||
      text.includes("todays report")
    ) {

      const today = getLocalDateKey();

      const daily = transactions.filter(
        item => item.date === today
      );

      const income = daily
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const expenses = daily
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      return `SUNNY DAILY REPORT
Date: ${today}
Income: ${formatMoney(income)}
Expenses: ${formatMoney(expenses)}
Net balance: ${formatMoney(income - expenses)}
Transactions: ${daily.length}`;
    }

    // MONTHLY REPORT
    if (
      text.includes("monthly report") ||
      text.includes("month report")
    ) {

      const month = getLocalDateKey().slice(0, 7);

      const monthly = transactions.filter(
        item => item.date.startsWith(month)
      );

      const income = monthly
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const expenses = monthly
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      return `SUNNY MONTHLY REPORT
Month: ${month}
Income: ${formatMoney(income)}
Expenses: ${formatMoney(expenses)}
Net balance: ${formatMoney(income - expenses)}
Transactions: ${monthly.length}`;
    }

    // TOTAL INCOME
    if (
      text.includes("total income") ||
      text.includes("total earning")
    ) {
      return `SUNNY: Total income is ${formatMoney(totalIncome)}.`;
    }
    
    // TOTAL EXPENSES
if (
  text.includes("total expense") ||
  text.includes("total expenses") ||
  text.includes("total expenditure") ||
  text.includes("total expenditures") ||
  text.includes("total kharcha")
) {
  return `SUNNY: Total expenses are ${formatMoney(totalExpenses)}.`;
}

    return null;
  }


  // ==================================
  // 7. LOAD FINANCE DATA
  // ==================================

  renderFinanceDashboard();

  // ==================================
  // 8. SUNNY GENERAL COMMAND ENGINE
  // ==================================

  /**
   * @param {string} message
   * @returns {string}
   */
  function sunnyReply(message) {

    const text = message
      .toLowerCase()
      .trim()
      .replace(/[.,!?]/g, "");

    if (
      text.includes("hey") ||
      text.includes("hello") ||
      text.includes("hi") ||
      text.includes("namaste")
    ) {
      return "Hello boss! SUNNY is ready. What can I help you with?";
    }

    if (
      text.includes("help") ||
      text.includes("what can you do") ||
      text.includes("kya kar sakte ho")
    ) {
      return "I can assist with Finance, Research, Email, Calendar, Memory and Tasks. Type HELP to see my capabilities.";
    }

    if (
      text.includes("time") ||
      text.includes("samay") ||
      text.includes("kitne baje")
    ) {
      return "Current time: " +
        new Date().toLocaleTimeString("en-IN");
    }

    if (
      text.includes("date") ||
      text.includes("today") ||
      text.includes("tarikh")
    ) {
      return "Today's date: " +
        new Date().toLocaleDateString("en-IN");
    }

    if (
      text.includes("expense") ||
      text.includes("expenses") ||
      text.includes("kharcha") ||
      text.includes("budget") ||
      text.includes("finance") ||
      text.includes("paisa")
    ) {
      return "Finance Agent is ready. Try: expense 200 food, income 5000 salary, show balance or monthly report.";
    }

    if (
      text.includes("task") ||
      text.includes("tasks") ||
      text.includes("work") ||
      text.includes("kaam")
    ) {
      return "Task Agent identified! Task management is coming soon.";
    }

    if (
      text.includes("remind") ||
      text.includes("reminder") ||
      text.includes("yaad dilana")
    ) {
      return "I understood that you need a reminder. Reminder scheduling is not active yet.";
    }

    if (
      text.includes("email") ||
      text.includes("gmail") ||
      text.includes("mail")
    ) {
      return "Email Agent identified. Gmail integration is coming soon.";
    }

    if (
      text.includes("calendar") ||
      text.includes("meeting") ||
      text.includes("schedule")
    ) {
      return "Calendar Agent identified. Calendar integration is coming soon.";
    }

    if (
      text.includes("research") ||
      text.includes("search") ||
      text.includes("information") ||
      text.includes("find")
    ) {
      return "Research Agent identified. Internet research integration is coming soon.";
    }

    if (
      text.includes("remember") ||
      text.includes("memory") ||
      text.includes("yaad rakho")
    ) {
      return "Memory Agent identified. Long-term memory storage is under development.";
    }

    return "I received your message, boss. I am still learning this command.";
  }

  // ==================================
  // 9. SEND COMMAND FUNCTION
  // ==================================

  function sendCommand() {

    const command = input.value.trim();

    if (!command) {
      response.textContent = "Please type a command first.";
      return;
    }

    try {

      const financeAnswer = handleFinanceCommand(command);

      const answer = financeAnswer || sunnyReply(command);

      response.textContent =
        "You: " + command + "\n\nSUNNY: " + answer;

      input.value = "";

    } catch (error) {

      console.error("SUNNY command error:", error);

      response.textContent =
        "SUNNY Error: " + error.message;
    }
  }

  // ==================================
  // 10. CONNECT SEND BUTTON
  // ==================================

  button.addEventListener("click", sendCommand);

  // ==================================
  // 11. CONNECT ENTER KEY
  // ==================================

  input.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
      sendCommand();
    }

  });

  // ==================================
  // 12. START SUNNY
  // ==================================

  response.textContent =
    "SUNNY command system connected successfully.";

  console.log("SUNNY command system connected successfully.");

});
