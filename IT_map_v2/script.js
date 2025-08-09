const image = document.getElementById("floorplan");
let selectedDevice = null;
let currentSection = "home";

// Funkcija za update object-fit
function updateObjectFit(imagePath) {
  if (imagePath.includes("home.jpg")) {
    image.style.objectFit = "cover";
  } else {
    image.style.objectFit = "contain";
  }
}

// Dodavanje uređaja
document.getElementById("add-device-btn").addEventListener("click", () => {
  const type = document.getElementById("device-type").value;
  const name = document.getElementById("device-name").value;

  if (!type || !name) return alert("Please fill all fields!");

  selectedDevice = { type, name };
  alert("Click on the image to place the device.");
});

// Klik na sliku za postavljanje uređaja
image.addEventListener("click", e => {
  if (!selectedDevice) return;

  const rect = image.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const xPercent = (x / rect.width) * 100;
  const yPercent = (y / rect.height) * 100;

  const newDevice = {
    ...selectedDevice,
    xPercent,
    yPercent,
    widthPercent: 5,
    heightPercent: 5,
    id: Date.now(),
    section: currentSection
  };

  addDeviceElement(newDevice);
  saveDevice(newDevice);

  selectedDevice = null;
  document.getElementById("device-name").value = "";
});

// Prikaz uređaja za sekciju
function loadDevicesForSection(section) {
  document.querySelectorAll(".device").forEach(d => d.remove());

  const devices = JSON.parse(localStorage.getItem("devices") || "[]");
  const filtered = devices.filter(d => d.section === section);
  filtered.forEach(d => addDeviceElement(d));
}

// Dodaje uređaj na sliku sa drag i resize
function addDeviceElement(device) {
  const el = document.createElement("div");
  el.classList.add("device");
  el.style.left = `${device.xPercent}%`;
  el.style.top = `${device.yPercent}%`;
  el.style.width = `${device.widthPercent}%`;
  el.style.height = `${device.heightPercent}%`;
  el.setAttribute("data-id", device.id);
  el.style.position = "absolute";

  // Postavljanje boje pozadine po tipu uređaja
  let bgColor = "rgba(0, 0, 255, 0.7)"; // default plava
  if (device.type === "Printer") {
    bgColor = "rgba(144, 238, 144, 0.7)"; // svetlo zelena
  } else if (device.type === "Industrial PC") {
    bgColor = "rgba(255, 99, 132, 0.7)"; // svetlo crvena
  }
  el.style.backgroundColor = bgColor;

  el.innerHTML = `
    <div class="device-content" style="width: 100%; height: 100%; cursor: move; display:flex; align-items:center; justify-content:center; text-align:center;">
      ${device.type}<br>${device.name}
      <button onclick="removeDevice(${device.id}, this)" style="position:absolute; top:2px; right:2px; font-size:12px; background:transparent; border:none; color:white; cursor:pointer;">✖</button>
    </div>
    <div class="resize-handle" style="
      position: absolute;
      width: 12px;
      height: 12px;
      background: white;
      border: 1px solid #000;
      bottom: 0;
      right: 0;
      cursor: se-resize;
      z-index: 10;
    "></div>
  `;

  document.querySelector(".image-container").appendChild(el);

  // Drag
  const deviceContent = el.querySelector(".device-content");
  deviceContent.addEventListener("mousedown", startDrag);
  deviceContent.addEventListener("touchstart", startDrag);

  // Resize
  const resizeHandle = el.querySelector(".resize-handle");
  resizeHandle.addEventListener("mousedown", startResize);
  resizeHandle.addEventListener("touchstart", startResize);
}

// Čuvanje uređaja u localStorage
function saveDevice(device) {
  const devices = JSON.parse(localStorage.getItem("devices") || "[]");
  const index = devices.findIndex(d => d.id === device.id);
  if (index > -1) {
    devices[index] = device;
  } else {
    devices.push(device);
  }
  localStorage.setItem("devices", JSON.stringify(devices));
}

// Uklanjanje uređaja
function removeDevice(id, btn) {
  const devices = JSON.parse(localStorage.getItem("devices") || "[]");
  const updated = devices.filter(d => d.id !== id);
  localStorage.setItem("devices", JSON.stringify(updated));
  btn.parentElement.parentElement.remove();
}

// Drag i Resize promenljive i funkcije

let dragTarget = null;
let dragOffsetX = 0;
let dragOffsetY = 0;
let resizingTarget = null;
let resizeStartWidth = 0;
let resizeStartHeight = 0;
let resizeStartX = 0;
let resizeStartY = 0;

function startDrag(e) {
  e.preventDefault();
  dragTarget = e.target.closest(".device");
  dragOffsetX = (e.type === "touchstart") ? e.touches[0].clientX : e.clientX;
  dragOffsetY = (e.type === "touchstart") ? e.touches[0].clientY : e.clientY;

  const rect = dragTarget.getBoundingClientRect();
  dragTarget.initialLeft = rect.left;
  dragTarget.initialTop = rect.top;

  window.addEventListener("mousemove", doDrag);
  window.addEventListener("mouseup", stopDrag);
  window.addEventListener("touchmove", doDrag);
  window.addEventListener("touchend", stopDrag);
}

function doDrag(e) {
  e.preventDefault();
  if (!dragTarget) return;

  let clientX = (e.type === "touchmove") ? e.touches[0].clientX : e.clientX;
  let clientY = (e.type === "touchmove") ? e.touches[0].clientY : e.clientY;

  const deltaX = clientX - dragOffsetX;
  const deltaY = clientY - dragOffsetY;

  const containerRect = image.getBoundingClientRect();

  let newLeft = dragTarget.initialLeft + deltaX;
  let newTop = dragTarget.initialTop + deltaY;

  newLeft = Math.min(Math.max(newLeft, containerRect.left), containerRect.right - dragTarget.offsetWidth);
  newTop = Math.min(Math.max(newTop, containerRect.top), containerRect.bottom - dragTarget.offsetHeight);

  const xPercent = ((newLeft - containerRect.left) / containerRect.width) * 100;
  const yPercent = ((newTop - containerRect.top) / containerRect.height) * 100;

  dragTarget.style.left = `${xPercent}%`;
  dragTarget.style.top = `${yPercent}%`;

  updateDevicePosition(Number(dragTarget.getAttribute("data-id")), xPercent, yPercent);
}

function stopDrag() {
  dragTarget = null;
  window.removeEventListener("mousemove", doDrag);
  window.removeEventListener("mouseup", stopDrag);
  window.removeEventListener("touchmove", doDrag);
  window.removeEventListener("touchend", stopDrag);
}

function startResize(e) {
  e.preventDefault();
  e.stopPropagation();

  resizingTarget = e.target.closest(".device");
  resizeStartX = (e.type === "touchstart") ? e.touches[0].clientX : e.clientX;
  resizeStartY = (e.type === "touchstart") ? e.touches[0].clientY : e.clientY;

  resizeStartWidth = resizingTarget.offsetWidth;
  resizeStartHeight = resizingTarget.offsetHeight;

  window.addEventListener("mousemove", doResize);
  window.addEventListener("mouseup", stopResize);
  window.addEventListener("touchmove", doResize);
  window.addEventListener("touchend", stopResize);
}

function doResize(e) {
  e.preventDefault();
  if (!resizingTarget) return;

  let clientX = (e.type === "touchmove") ? e.touches[0].clientX : e.clientX;
  let clientY = (e.type === "touchmove") ? e.touches[0].clientY : e.clientY;

  const deltaX = clientX - resizeStartX;
  const deltaY = clientY - resizeStartY;

  const containerRect = image.getBoundingClientRect();

  let newWidth = resizeStartWidth + deltaX;
  let newHeight = resizeStartHeight + deltaY;

  newWidth = Math.max(newWidth, 30);
  newHeight = Math.max(newHeight, 20);

  newWidth = Math.min(newWidth, containerRect.right - resizingTarget.getBoundingClientRect().left);
  newHeight = Math.min(newHeight, containerRect.bottom - resizingTarget.getBoundingClientRect().top);

  resizingTarget.style.width = `${newWidth}px`;
  resizingTarget.style.height = `${newHeight}px`;

  const widthPercent = (newWidth / containerRect.width) * 100;
  const heightPercent = (newHeight / containerRect.height) * 100;

  updateDeviceSize(Number(resizingTarget.getAttribute("data-id")), widthPercent, heightPercent);
}

function stopResize() {
  resizingTarget = null;
  window.removeEventListener("mousemove", doResize);
  window.removeEventListener("mouseup", stopResize);
  window.removeEventListener("touchmove", doResize);
  window.removeEventListener("touchend", stopResize);
}

function updateDevicePosition(id, xPercent, yPercent) {
  const devices = JSON.parse(localStorage.getItem("devices") || "[]");
  const index = devices.findIndex(d => d.id === id);
  if (index > -1) {
    devices[index].xPercent = xPercent;
    devices[index].yPercent = yPercent;
    localStorage.setItem("devices", JSON.stringify(devices));
  }
}

function updateDeviceSize(id, widthPercent, heightPercent) {
  const devices = JSON.parse(localStorage.getItem("devices") || "[]");
  const index = devices.findIndex(d => d.id === id);
  if (index > -1) {
    devices[index].widthPercent = widthPercent;
    devices[index].heightPercent = heightPercent;
    localStorage.setItem("devices", JSON.stringify(devices));
  }
}

// Linkovi u navbaru
document.querySelectorAll(".nav-links a[data-section]").forEach(link => {
  link.addEventListener("click", e => {
    e.preventDefault();

    const section = link.getAttribute("data-section");
    const imagePath = `img/${link.getAttribute("data-image")}`;

    currentSection = section;

    image.setAttribute("src", imagePath);
    updateObjectFit(imagePath);

    localStorage.setItem("currentSection", currentSection);
    localStorage.setItem("currentImage", imagePath);

    loadDevicesForSection(currentSection);
  });
});

// Učitavanje poslednje sekcije na reload-u
window.addEventListener("load", () => {
  currentSection = localStorage.getItem("currentSection") || "home";
  const savedImage = localStorage.getItem("currentImage") || "img/home.jpg";

  image.setAttribute("src", savedImage);
  updateObjectFit(savedImage);

  loadDevicesForSection(currentSection);
});

// Klik na logo prikazuje Home
document.getElementById("logo").addEventListener("click", () => {
  currentSection = "home";
  const homeImagePath = "img/home.jpg";
  image.setAttribute("src", homeImagePath);
  updateObjectFit(homeImagePath);
  localStorage.setItem("currentSection", currentSection);
  localStorage.setItem("currentImage", homeImagePath);

  loadDevicesForSection(currentSection);
});
// Hamburger meni toggle
document.getElementById("menu-toggle").addEventListener("click", () => {
  document.querySelector(".nav-links").classList.toggle("show");
});