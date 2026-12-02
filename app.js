"use strict";

const axes = Object.keys(profiles);
const opportunities = Object.fromEntries(axes.map(axis => [
  axis, questions.filter(item => item.options.some(option => option.axis === axis)).length
]));

function matchPerson(choices) {
  if (choices.length !== questions.length ||
      questions.some((item, index) => !item.options[choices[index]])) {
    throw new RangeError("请完成全部题目");
  }
  const counts = Object.fromEntries(axes.map(axis => [axis, 0]));
  const latest = Object.fromEntries(axes.map(axis => [axis, -1]));
  questions.forEach((item, index) => {
    const { axis } = item.options[choices[index]];
    counts[axis] += 1;
    latest[axis] = index;
  });
  // 按得分占该维度可得分的比例排序。并列时依次看原始票数和最近一次选择。
  const ranked = [...axes].sort((a, b) =>
    counts[b] * opportunities[a] - counts[a] * opportunities[b] ||
    counts[b] - counts[a] ||
    latest[b] - latest[a]
  );
  return profiles[ranked[0]];
}

const byId = id => document.getElementById(id);
const home = byId("home");
const quiz = byId("quiz");
const result = byId("result");
const form = byId("form");
const options = byId("options");
const next = byId("next");
const question = byId("question");
let choices = [];
let current = 0;

function reveal(element, focusTarget) {
  for (const page of [home, quiz, result]) page.hidden = page !== element;
  element.classList.remove("enter");
  void element.offsetWidth;
  element.classList.add("enter");
  focusTarget.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function updateProgress() {
  const answered = choices.filter(choice => choice !== null).length;
  byId("saved").textContent = "已答 " + answered + " 道";
  byId("progress").value = answered;
  next.disabled = choices[current] === null;
}

function showQuestion() {
  const item = questions[current];
  question.textContent = item.prompt;
  byId("position").textContent = "第 " + (current + 1) + " / " + questions.length + " 题";
  byId("back").disabled = current === 0;
  next.textContent = current === questions.length - 1 ? "查看结果" : "下一题";
  options.replaceChildren(...item.options.map((option, index) => {
    const label = document.createElement("label");
    label.className = "option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "answer";
    radio.value = String(index);
    radio.checked = choices[current] === index;
    label.append(radio, document.createTextNode(option.text));
    return label;
  }));
  updateProgress();
  reveal(quiz, question);
}

function showResult() {
  const profile = matchPerson(choices);
  for (const key of ["person", "type", "motto", "reason", "strength", "relationship", "easter"]) {
    byId(key).textContent = profile[key];
  }
  byId("traits").replaceChildren(...profile.traits.map(trait => {
    const item = document.createElement("li");
    item.textContent = trait;
    return item;
  }));
  reveal(result, byId("person"));
}

function start() {
  choices = Array(questions.length).fill(null);
  current = 0;
  byId("progress").max = questions.length;
  showQuestion();
}

options.addEventListener("change", event => {
  if (event.target.name !== "answer") return;
  choices[current] = Number(event.target.value);
  updateProgress();
});
form.addEventListener("submit", event => {
  event.preventDefault();
  if (choices[current] === null) return;
  if (current === questions.length - 1) {
    showResult();
    return;
  }
  current += 1;
  showQuestion();
});
byId("start").addEventListener("click", start);
byId("restart").addEventListener("click", start);
byId("back").addEventListener("click", () => {
  if (current === 0) return;
  current -= 1;
  showQuestion();
});
