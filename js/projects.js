(() => {
  const projectButtons = [...document.querySelectorAll("[data-project-target]")];
  const projectPanels = [...document.querySelectorAll(".project-panel")];

  projectButtons.forEach(button => {
    button.addEventListener("click", () => {
      const activePanelId = button.dataset.projectTarget;
      projectButtons.forEach(item => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      projectPanels.forEach(panel => {
        panel.hidden = panel.id !== activePanelId;
      });
    });
  });

  const gateButtons = [...document.querySelectorAll("[data-gate]")];
  const inputButtons = [...document.querySelectorAll("[data-gate-input]")];
  const gateTitle = document.getElementById("gate-title");
  const gateDescription = document.getElementById("gate-description");
  const gateRule = document.getElementById("gate-rule");
  const gateOutput = document.getElementById("gate-output");
  const gateExplanation = document.getElementById("gate-explanation");
  const inputValues = { A: 0, B: 0 };
  const gates = {
    NOT: {
      title: "NOT gate",
      description: "A NOT gate inverts input A: 0 becomes 1, and 1 becomes 0. Input B is ignored.",
      rule: "Y = NOT A",
      calculate: () => 1 - inputValues.A
    },
    AND: {
      title: "AND gate",
      description: "An AND gate outputs 1 only when both inputs are 1.",
      rule: "Y = A AND B",
      calculate: () => Number(inputValues.A === 1 && inputValues.B === 1)
    },
    OR: {
      title: "OR gate",
      description: "An OR gate outputs 1 when either input or both inputs are 1.",
      rule: "Y = A OR B",
      calculate: () => Number(inputValues.A === 1 || inputValues.B === 1)
    }
  };
  let selectedGate = "AND";

  function updateGateLab() {
    const gate = gates[selectedGate];
    const output = gate.calculate();
    gateTitle.textContent = gate.title;
    gateDescription.textContent = gate.description;
    gateRule.textContent = gate.rule;
    gateOutput.textContent = String(output);
    gateExplanation.textContent = selectedGate === "NOT"
      ? `With A=${inputValues.A} and B=${inputValues.B}, the NOT gate outputs ${output}. Input B is ignored.`
      : `With A=${inputValues.A} and B=${inputValues.B}, the ${selectedGate} gate outputs ${output}.`;

    gateButtons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.gate === selectedGate));
    });
    inputButtons.forEach(button => {
      const input = button.dataset.gateInput;
      const value = inputValues[input];
      document.getElementById(`input-${input.toLowerCase()}-value`).textContent = String(value);
      button.setAttribute("aria-pressed", String(value === 1));
      button.setAttribute("aria-label", `Input ${input} is ${value}. Toggle input.`);
    });
  }

  gateButtons.forEach(button => {
    button.addEventListener("click", () => {
      selectedGate = button.dataset.gate;
      updateGateLab();
    });
  });
  inputButtons.forEach(button => {
    button.addEventListener("click", () => {
      const input = button.dataset.gateInput;
      inputValues[input] = 1 - inputValues[input];
      updateGateLab();
    });
  });

  updateGateLab();
})();
