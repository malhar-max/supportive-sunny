// @ts-nocheck
document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  // =========================================
  // 1. SUNNY INITIALIZATION
  // =========================================

  const $ = function (id) {
    return document.getElementById(id);
  };

  const input = $("commandInput");
  const sendButton = $("sendButton");
  const voiceButton = $("voiceButton");
  const voiceStatus = $("voiceStatus");
  const responseBox = $("responseBox");

  const amountInput = $("financeAmount");
  const categoryInput = $("financeCategory");
  const typeInput = $("financeType");
  const saveTransactionButton = $("saveTransaction");
  const resetFinanceButton = $("resetFinance");

  const STORAGE = {
    finance: "sunny_finance_transactions_v1",
    tasks: "sunny_tasks_v1",
    memory: "sunny_memory_v1",
    events: "sunny_events_v1"
  };

  if (!input || !sendButton || !responseBox) {
    console.error("SUNNY: Required dashboard elements missing.");
    return;
  }

  function loadData(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value === null ? fallback : value;
    } catch (error) {
      console.error("SUNNY storage error:", error);
      return fallback;
    }
  }

  function saveData(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("SUNNY storage error:", error);
      return false;
    }
  }

  let transactions = loadData(STORAGE.finance, []);
  let tasks = loadData(STORAGE.tasks, []);
  let memories = loadData(STORAGE.memory, []);
  let events = loadData(STORAGE.events, []);

  if (!Array.isArray(transactions)) transactions = [];
  if (!Array.isArray(tasks)) tasks = [];
  if (!Array.isArray(memories)) memories = [];
  if (!Array.isArray(events)) events = [];

  function money(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function today() {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  }

  function reply(message) {
    responseBox.textContent = "SUNNY:\n" + message;
    return message;
  }

  // =========================================
  // 2. FINANCE AGENT
  // =========================================

  function totals(list) {
    let income = 0;
    let expenses = 0;

    list.forEach(function (item) {
      if (item.type === "income") income += Number(item.amount) || 0;
      if (item.type === "expense") expenses += Number(item.amount) || 0;
    });

    return {
      income: income,
      expenses: expenses,
      balance: income - expenses
    };
  }

  function renderFinance() {
    const result = totals(transactions);

    $("totalIncome").textContent = money(result.income);
    $("totalExpenses").textContent = money(result.expenses);
    $("availableBalance").textContent = money(result.balance);

    const history = $("transactionHistory");
    history.replaceChildren();

    if (!transactions.length) {
      history.textContent = "No transactions yet.";
      return;
    }

    transactions.slice().reverse().forEach(function (item) {
      const row = document.createElement("div");
      row.className = "transaction-item";

      const label = document.createElement("span");
      label.textContent =
        item.type.toUpperCase() + " | " +
        item.category + " | " + item.date;

      const value = document.createElement("strong");
      value.textContent =
        (item.type === "income" ? "+" : "-") + money(item.amount);

      row.append(label, value);
      history.appendChild(row);
    });
  }

  function addFinance(type, amount, category) {
    amount = Number(amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    const item = {
      id: Date.now().toString(),
      type: type,
      amount: amount,
      category: category || "General",
      date: today()
    };

    transactions.push(item);

    if (!saveData(STORAGE.finance, transactions)) {
      transactions.pop();
      return false;
    }

    renderFinance();
    return true;
  }

  function financeCommand(command) {
    const match = command.match(
      /^(?:(?:add|record)\s+)?(income|earning|earnings|kamai|expense|expenses|kharcha)\s+(\d+(?:\.\d{1,2})?)(?:\s+(.+))?$/
    );

    if (match) {
      const type = ["income", "earning", "earnings", "kamai"]
        .includes(match[1]) ? "income" : "expense";

      const category = match[3] || "General";

      if (addFinance(type, match[2], category)) {
        return type + " recorded: " + money(match[2]) +
          "\nCategory: " + category;
      }

      return "Please enter a valid amount.";
    }

    const result = totals(transactions);

    if (/^(show )?(my )?(available )?balance$/.test(command) ||
        command.includes("show balance")) {
      return "Available balance: " + money(result.balance) +
        "\nIncome: " + money(result.income) +
        "\nExpenses: " + money(result.expenses);
    }

    if (command.includes("total income") ||
        command === "income report") {
      return "Total income: " + money(result.income);
    }

    if (command.includes("total expense") ||
        command.includes("total expenditure") ||
        command === "expense report") {
      return "Total expenses: " + money(result.expenses);
    }

    if (command.includes("daily report") ||
        command.includes("today report")) {
      const list = transactions.filter(function (item) {
        return item.date === today();
      });

      const t = totals(list);

      return "DAILY REPORT\nDate: " + today() +
        "\nIncome: " + money(t.income) +
        "\nExpenses: " + money(t.expenses) +
        "\nNet: " + money(t.balance);
    }

    if (command.includes("monthly report") ||
        command.includes("month report")) {
      const month = today().slice(0, 7);

      const list = transactions.filter(function (item) {
        return item.date.startsWith(month);
      });

      const t = totals(list);

      return "MONTHLY REPORT\nMonth: " + month +
        "\nIncome: " + money(t.income) +
        "\nExpenses: " + money(t.expenses) +
        "\nNet: " + money(t.balance);
    }

    return null;
  }

  if (saveTransactionButton) {
    saveTransactionButton.addEventListener("click", function () {
      const amount = Number(amountInput.value);
      const category = categoryInput.value.trim() || "General";

      if (addFinance(typeInput.value, amount, category)) {
        reply("Transaction saved successfully.");
        amountInput.value = "";
        categoryInput.value = "";
      } else {
        reply("Please enter a valid amount.");
      }
    });
  }

  if (resetFinanceButton) {
    resetFinanceButton.addEventListener("click", function () {
      if (!confirm("Delete all finance transactions?")) return;

      const oldData = transactions;
      transactions = [];

      if (saveData(STORAGE.finance, transactions)) {
        renderFinance();
        reply("Finance records reset.");
      } else {
        transactions = oldData;
        reply("Could not reset finance records.");
      }
    });
  }

  // =========================================
  // 3. TASK AGENT
  // =========================================

  function taskCommand(command) {
    const addMatch = command.match(
      /^(?:add|create|new)\s+task\s+(.+)$/
    );

    if (addMatch) {
      const task = {
        id: Date.now().toString(),
        title: addMatch[1],
        done: false
      };

      tasks.push(task);

      if (!saveData(STORAGE.tasks, tasks)) {
        tasks.pop();
        return "Could not save the task.";
      }

      return "Task added: " + task.title;
    }

    if (command === "show tasks" || command === "my tasks") {
      if (!tasks.length) return "You have no saved tasks.";

      return "YOUR TASKS\n" + tasks.map(function (task, index) {
        return (index + 1) + ". " +
          (task.done ? "[DONE] " : "[PENDING] ") + task.title;
      }).join("\n");
    }

    if (command.startsWith("complete task ")) {
      const number = Number(command.replace("complete task ", ""));

      if (!Number.isInteger(number) || number < 1 ||
          number > tasks.length) {
        return "Please give a valid task number.";
      }

      tasks[number - 1].done = true;
      saveData(STORAGE.tasks, tasks);

      return "Task completed: " + tasks[number - 1].title;
    }

    return null;
  }

  // =========================================
  // 4. MEMORY AGENT
  // =========================================

  function memoryCommand(command) {
    const match = command.match(
      /^(?:remember|save memory|remember that)\s+(.+)$/
    );

    if (match) {
      memories.push({
        note: match[1],
        date: today()
      });

      if (!saveData(STORAGE.memory, memories)) {
        memories.pop();
        return "Could not save that memory.";
      }

      return "I saved this note: " + match[1];
    }

    if (command === "show memory" || command === "show memories") {
      if (!memories.length) return "No saved memories yet.";

      return "SAVED MEMORIES\n" + memories.map(function (item, index) {
        return (index + 1) + ". " + item.note;
      }).join("\n");
    }

    return null;
  }

  // =========================================
  // 5. RESEARCH AGENT
  // =========================================

  function researchCommand(command) {
    if (!command.startsWith("research ")) return null;

    const query = command.slice(9).trim();

    if (!query) return "Please tell me what to research.";

    const url = "https://www.google.com/search?q=" +
      encodeURIComponent(query);

    window.open(url, "_blank", "noopener");

    return "I opened a web search for: " + query +
      "\nReview the search results to continue your research.";
  }

  // =========================================
  // 6. EMAIL AGENT
  // =========================================

  function emailCommand(command) {
    if (command === "email help") {
      return "EMAIL AGENT\nUse: email draft recipient@example.com subject Your subject\nThis creates a draft in your device's email application.";
    }

    const match = command.match(
      /^email draft\s+(\S+)\s+subject\s+(.+)$/
    );

    if (match) {
      const recipient = match[1];
      const subject = match[2];

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
        return "Please provide a valid email address.";
      }

      const url = "mailto:" + encodeURIComponent(recipient) +
        "?subject=" + encodeURIComponent(subject);

      window.location.href = url;

      return "Opening your email application with a new draft.";
    }

    return null;
  }

  // =========================================
  // 7. CALENDAR AGENT
  // =========================================

  function calendarCommand(command) {
    const match = command.match(
      /^add event\s+(.+)\s+on\s+(\d{4}-\d{2}-\d{2})$/
    );

    if (match) {
      const title = match[1];
      const date = match[2];

      const parsed = new Date(date + "T00:00:00");

      if (Number.isNaN(parsed.getTime()) ||
          parsed.toISOString().slice(0, 10) !== date) {
        return "Please provide a valid date in YYYY-MM-DD format.";
      }

      events.push({
        title: title,
        date: date
      });

      if (!saveData(STORAGE.events, events)) {
        events.pop();
        return "Could not save this event.";
      }

      return "Event saved locally: " + title + " on " + date;
    }

    if (command === "show events" || command === "show calendar") {
      if (!events.length) return "No saved events.";

      return "YOUR EVENTS\n" + events.map(function (item, index) {
        return (index + 1) + ". " + item.title + " — " + item.date;
      }).join("\n");
    }

    return null;
  }

  // =========================================
  // 8. MAIN SUNNY COMMAND BRAIN
  // =========================================

  function handleCommand(message) {
    const command = message.toLowerCase().trim();

    if (!command) return "Please enter a command.";

    const handlers = [
      financeCommand,
      taskCommand,
      memoryCommand,
      researchCommand,
      emailCommand,
      calendarCommand
    ];

    for (const handler of handlers) {
      const answer = handler(command);
      if (answer !== null) return answer;
    }

    if (/^(hi|hello|hey|hey boss)$/.test(command)) {
      return "Hello Boss! SUNNY is ready. What can I help you with?";
    }

    if (command.includes("who are you")) {
      return "I am SUPPORTIVE SUNNY, your personal assistant.";
    }

    if (command === "help" || command === "commands") {
      return "SUNNY COMMANDS\n\n" +
        "Finance: income 500 salary\n" +
        "Finance: expense 100 food\n" +
        "Finance: show balance\n" +
        "Finance: daily report\n" +
        "Finance: monthly report\n" +
        "Tasks: add task finish assignment\n" +
        "Tasks: show tasks\n" +
        "Tasks: complete task 1\n" +
        "Memory: remember my goal is to learn AI\n" +
        "Memory: show memory\n" +
        "Research: research fintech trends\n" +
        "Email: email help\n" +
        "Calendar: add event college meeting on 2027-01-05\n" +
        "Calendar: show events";
    }

    if (command.includes("thank")) {
      return "You're welcome! I'm here to help.";
    }

    return "I received your message, but I don't understand that command yet. Type HELP to see supported commands.";
  }

  // =========================================
  // 9. TEXT COMMAND INPUT
  // =========================================

  function sendCommand() {
    const message = input.value.trim();

    if (!message) {
      reply("Please type a command first.");
      return "";
    }

    const answer = handleCommand(message);

    responseBox.textContent =
      "You: " + message + "\n\nSUNNY: " + answer;

    input.value = "";
    return answer;
  }

  sendButton.addEventListener("click", sendCommand);

  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") sendCommand();
  });

  document.querySelectorAll("[data-command]").forEach(function (button) {
    button.addEventListener("click", function () {
      input.value = button.getAttribute("data-command");
      sendCommand();
    });
  });

  // =========================================
  // 10. VOICE ASSISTANT
  // =========================================

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  let recognition = null;
  let isListening = false;

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      voiceStatus.textContent = "Speech output unavailable.";
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);
  }

  if (voiceButton && voiceStatus) {
    if (!SpeechRecognition) {
      voiceStatus.textContent =
        "Speech recognition unavailable in this browser.";
      voiceButton.disabled = true;
    } else {
      recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = function () {
        isListening = true;
        voiceStatus.textContent = "SUNNY is listening...";
        voiceButton.textContent = "🔴 LISTENING";
      };

      recognition.onresult = function (event) {
        const spoken = event.results[0][0].transcript;

        input.value = spoken;

        const answer = handleCommand(spoken);

        responseBox.textContent =
          "You: " + spoken + "\n\nSUNNY: " + answer;

        speak(answer);
        input.value = "";
      };

      recognition.onerror = function (event) {
        voiceStatus.textContent = "Voice error: " + event.error;
      };

      recognition.onend = function () {
        isListening = false;
        voiceButton.textContent = "🎤 MIC";
        voiceStatus.textContent = "Voice assistant ready.";
      };

      voiceButton.addEventListener("click", function () {
        if (isListening) {
          recognition.stop();
          return;
        }

        try {
          recognition.start();
        } catch (error) {
          voiceStatus.textContent =
            "Please wait and try again.";
        }
      });
    }
  }

  // =========================================
  // 11. START SUNNY
  // =========================================

  renderFinance();

  console.log("SUPPORTIVE SUNNY V1 initialized.");
  reply("Hello Boss! All local agents are ready. Type HELP to see my commands.");
});
