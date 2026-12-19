// ==========================================
// JALNET - CIVIC WATER INTELLIGENCE
// Interactive prototype
// ==========================================

// Illustrative demo data only.
// These are not verified municipal measurements.

const zones = [
  {
    id: 1,
    name: "Butibori Central",
    lat: 20.940,
    lng: 79.000,
    demand: 85000,
    supply: 76000,
    status: "High"
  },
  {
    id: 2,
    name: "Butibori East",
    lat: 20.948,
    lng: 79.015,
    demand: 95000,
    supply: 58000,
    status: "High"
  },
  {
    id: 3,
    name: "Butibori West",
    lat: 20.932,
    lng: 78.985,
    demand: 60000,
    supply: 65000,
    status: "Normal"
  },
  {
    id: 4,
    name: "Butibori South",
    lat: 20.925,
    lng: 79.005,
    demand: 70000,
    supply: 55000,
    status: "Moderate"
  }
];

const defaultReports = [
  {
    id: "JAL-10001",
    name: "Demo Citizen",
    type: "Water leakage",
    description: "Illustrative demo report for a water leakage.",
    lat: 20.944,
    lng: 79.009,
    status: "Pending",
    date: new Date().toLocaleDateString("en-IN"),
    photo: ""
  }
];

// ==========================================
// DOM ELEMENTS
// ==========================================

const reportModal = document.getElementById("reportModal");
const successModal = document.getElementById("successModal");
const reportForm = document.getElementById("reportForm");

const locationText = document.getElementById("locationText");
const photoInput = document.getElementById("issuePhoto");
const photoPreview = document.getElementById("photoPreview");

let selectedLocation = null;
let selectedPhoto = "";
let reports = loadReports();

// ==========================================
// LOCAL STORAGE
// ==========================================

function loadReports() {
  try {
    const saved = localStorage.getItem("jalnet_reports");

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Unable to read saved reports:", error);
  }

  return defaultReports;
}

function saveReports() {
  try {
    localStorage.setItem("jalnet_reports", JSON.stringify(reports));
    return true;
  } catch (error) {
    console.error("Storage error:", error);
    return false;
  }
}

// ==========================================
// MAP INITIALIZATION
// ==========================================

const map = L.map("map", {
  zoomControl: true,
  scrollWheelZoom: true
}).setView([20.940, 79.000], 14);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

const demandLayer = L.layerGroup().addTo(map);
const complaintLayer = L.layerGroup().addTo(map);

let selectedMarker = null;

function createPin(type) {
  return L.divIcon({
    className: "",
    html: `<div class="custom-pin ${type}"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
}

// ==========================================
// DRAW DEMAND ZONES
// ==========================================

function drawZones() {
  demandLayer.clearLayers();

  zones.forEach(zone => {
    let color = "#168653";
    let type = "normal";

    if (zone.status === "High") {
      color = "#e60023";
      type = "high";
    } else if (zone.status === "Moderate") {
      color = "#d98218";
      type = "moderate";
    }

    const circle = L.circle([zone.lat, zone.lng], {
      radius: 350,
      color: color,
      fillColor: color,
      fillOpacity: 0.15,
      weight: 2
    });

    const marker = L.marker([zone.lat, zone.lng], {
      icon: createPin(type)
    });

    marker.bindPopup(`
      <div class="popup-title">${zone.name}</div>
      <div class="popup-text">
        Demand: ${zone.demand.toLocaleString("en-IN")} units<br>
        Supply: ${zone.supply.toLocaleString("en-IN")} units<br>
        Status: <strong>${zone.status}</strong>
      </div>
      <button class="popup-action"
        onclick="selectZone(${zone.id})">
        Explore this zone →
      </button>
    `);

    circle.addTo(demandLayer);
    marker.addTo(demandLayer);
  });
}

// ==========================================
// ZONE PANEL
// ==========================================

function renderZones() {
  const zoneList = document.getElementById("zoneList");

  zoneList.innerHTML = zones.map(zone => {
    const percentage = Math.min(
      100,
      Math.round((zone.supply / zone.demand) * 100)
    );

    const statusClass =
      zone.status === "High" ? "high" :
      zone.status === "Moderate" ? "moderate" : "normal";

    const barColor =
      zone.status === "High" ? "#e60023" :
      zone.status === "Moderate" ? "#d98218" : "#168653";

    return `
      <div class="zone-item" onclick="selectZone(${zone.id})">
        <div class="zone-top">
          <span class="zone-name">${zone.name}</span>
          <span class="zone-status ${statusClass}">
            ${zone.status}
          </span>
        </div>

        <div class="zone-values">
          <span>Demand ${zone.demand.toLocaleString("en-IN")}</span>
          <span>Supply ${zone.supply.toLocaleString("en-IN")}</span>
        </div>

        <div class="zone-bar">
          <span style="width:${percentage}%;background:${barColor}"></span>
        </div>
      </div>
    `;
  }).join("");
}

function selectZone(id) {
  const zone = zones.find(item => item.id === id);

  if (!zone) return;

  map.flyTo([zone.lat, zone.lng], 16, {
    duration: 1
  });

  demandLayer.eachLayer(layer => {
    if (layer instanceof L.Marker) {
      const point = layer.getLatLng();

      if (
        Math.abs(point.lat - zone.lat) < 0.00001 &&
        Math.abs(point.lng - zone.lng) < 0.00001
      ) {
        layer.openPopup();
      }
    }
  });
}

// ==========================================
// COMPLAINT MARKERS
// ==========================================

function drawComplaints() {
  complaintLayer.clearLayers();

  reports.forEach(report => {
    if (
      typeof report.lat !== "number" ||
      typeof report.lng !== "number"
    ) return;

    const marker = L.marker([report.lat, report.lng], {
      icon: createPin("complaint")
    });

    marker.bindPopup(`
      <div class="popup-title">${report.type}</div>
      <div class="popup-text">
        Report ID: ${report.id}<br>
        Status: ${report.status}<br>
        Location: ${report.lat.toFixed(5)}, ${report.lng.toFixed(5)}
      </div>
      <button class="popup-action"
        onclick="focusReport('${report.id}')">
        View report →
      </button>
    `);

    marker.addTo(complaintLayer);
  });
}

function focusReport(id) {
  const report = reports.find(item => item.id === id);

  if (!report) return;

  map.flyTo([report.lat, report.lng], 17, {
    duration: 1
  });

  document.getElementById("reports-section").scrollIntoView({
    behavior: "smooth"
  });
}

// ==========================================
// MAP CLICK - SELECT REPORT LOCATION
// ==========================================

map.on("click", function(event) {
  selectedLocation = {
    lat: event.latlng.lat,
    lng: event.latlng.lng
  };

  locationText.textContent =
    `${selectedLocation.lat.toFixed(5)}, ${selectedLocation.lng.toFixed(5)}`;

  locationText.classList.add("selected");

  if (selectedMarker) {
    map.removeLayer(selectedMarker);
  }

  selectedMarker = L.marker(
    [selectedLocation.lat, selectedLocation.lng],
    {
      draggable: true
    }
  ).addTo(map);

  selectedMarker.bindPopup("Selected complaint location").openPopup();

  selectedMarker.on("dragend", function() {
    const position = selectedMarker.getLatLng();

    selectedLocation = {
      lat: position.lat,
      lng: position.lng
    };

    locationText.textContent =
      `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`;
  });

  if (reportModal.classList.contains("show")) {
    locationText.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  }
});

// ==========================================
// MAP CONTROLS
// ==========================================

document.getElementById("resetMap").addEventListener("click", () => {
  map.flyTo([20.940, 79.000], 14);
});

document.getElementById("demandToggle").addEventListener("change", event => {
  if (event.target.checked) {
    map.addLayer(demandLayer);
  } else {
    map.removeLayer(demandLayer);
  }
});

document.getElementById("complaintToggle").addEventListener("change", event => {
  if (event.target.checked) {
    map.addLayer(complaintLayer);
  } else {
    map.removeLayer(complaintLayer);
  }
});

// ==========================================
// MODAL CONTROLS
// ==========================================

function openReportModal() {
  reportModal.classList.add("show");

  setTimeout(() => {
    map.invalidateSize();
  }, 150);
}

function closeReportModal() {
  reportModal.classList.remove("show");
}

document.getElementById("topReportBtn").addEventListener(
  "click", openReportModal
);

document.getElementById("mapReportBtn").addEventListener(
  "click", openReportModal
);

document.getElementById("sidebarReport").addEventListener(
  "click", openReportModal
);

document.getElementById("closeModal").addEventListener(
  "click", closeReportModal
);

document.getElementById("cancelReport").addEventListener(
  "click", closeReportModal
);

document.getElementById("chooseLocation").addEventListener("click", () => {
  closeReportModal();

  document.getElementById("map-section").scrollIntoView({
    behavior: "smooth"
  });

  alert("Click anywhere on the map to select your complaint location.");

  setTimeout(() => {
    map.invalidateSize();
  }, 400);
});

reportModal.addEventListener("click", event => {
  if (event.target === reportModal) {
    closeReportModal();
  }
});

// ==========================================
// PHOTO UPLOAD + PREVIEW
// ==========================================

photoInput.addEventListener("change", function(event) {
  const file = event.target.files[0];

  selectedPhoto = "";
  photoPreview.innerHTML = "";
  document.getElementById("formError").textContent = "";

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    document.getElementById("formError").textContent =
      "Please choose a valid image.";
    photoInput.value = "";
    return;
  }

  if (file.size > 1024 * 1024) {
    document.getElementById("formError").textContent =
      "Image must be smaller than 1 MB.";
    photoInput.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function() {
    selectedPhoto = reader.result;

    const image = document.createElement("img");
    image.src = selectedPhoto;
    image.alt = "Uploaded complaint photo preview";

    photoPreview.replaceChildren(image);
  };

  reader.onerror = function() {
    document.getElementById("formError").textContent =
      "Could not read this image. Please try another.";
  };

  reader.readAsDataURL(file);
});

// ==========================================
// SUBMIT COMPLAINT
// ==========================================

reportForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const name = document.getElementById("reporterName").value.trim();
  const phone = document.getElementById("reporterPhone").value.trim();
  const type = document.getElementById("issueType").value;
  const description =
    document.getElementById("issueDescription").value.trim();

  const errorBox = document.getElementById("formError");
  errorBox.textContent = "";

  if (!name || !type || !description) {
    errorBox.textContent = "Please complete all required fields.";
    return;
  }

  if (!selectedLocation) {
    errorBox.textContent =
      "Please select a location on the map before submitting.";
    return;
  }

  if (phone && !/^[0-9+\-\s()]{7,15}$/.test(phone)) {
    errorBox.textContent = "Please enter a valid contact number.";
    return;
  }

  const reportId =
    "JAL-" + Date.now().toString().slice(-7);

  const newReport = {
    id: reportId,
    name,
    phone,
    type,
    description,
    lat: selectedLocation.lat,
    lng: selectedLocation.lng,
    status: "Pending",
    date: new Date().toLocaleDateString("en-IN"),
    photo: selectedPhoto
  };

  reports.unshift(newReport);

  const saved = saveReports();

  renderReports();
  drawComplaints();
  updateStats();

  closeReportModal();

  document.getElementById("successId").textContent = reportId;
  successModal.classList.add("show");

  if (!saved) {
    console.warn("Report was added for this session but storage failed.");
  }

  reportForm.reset();
  selectedLocation = null;
  selectedPhoto = "";
  photoPreview.innerHTML = "";
  locationText.textContent = "No location selected";
  locationText.classList.remove("selected");

  if (selectedMarker) {
    map.removeLayer(selectedMarker);
    selectedMarker = null;
  }
});

document.getElementById("successDone").addEventListener("click", () => {
  successModal.classList.remove("show");

  document.getElementById("reports-section").scrollIntoView({
    behavior: "smooth"
  });
});

// ==========================================
// REPORT HISTORY
// ==========================================

function renderReports() {
  const reportList = document.getElementById("reportList");

  if (!reports.length) {
    reportList.innerHTML = `
      <div class="report-row">
        <span>No reports submitted yet.</span>
      </div>
    `;
    return;
  }

  reportList.innerHTML = reports.map(report => `
    <div class="report-row">
      <div>
        <span class="report-title">${escapeHTML(report.type)}</span>
        <span class="report-description">
          ${escapeHTML(report.description)}
        </span>
      </div>

      <span class="report-location">
        ${Number(report.lat).toFixed(4)},
        ${Number(report.lng).toFixed(4)}
      </span>

      <span>
        <span class="pending-badge">${escapeHTML(report.status)}</span>
      </span>

      <span class="report-id">${escapeHTML(report.id)}</span>
    </div>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

// ==========================================
// DASHBOARD COUNTERS
// ==========================================

function updateStats() {
  document.getElementById("zoneCount").textContent =
    String(zones.length).padStart(2, "0");

  document.getElementById("issueCount").textContent =
    String(reports.length).padStart(2, "0");

  document.getElementById("highCount").textContent =
    String(zones.filter(zone => zone.status === "High").length)
      .padStart(2, "0");

  document.getElementById("reportTotal").textContent =
    `${String(reports.length).padStart(2, "0")} REPORTS`;
}

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

document.querySelectorAll("[data-scroll]").forEach(button => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.scroll);

    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});

// ==========================================
// INITIAL RENDER
// ==========================================

drawZones();
renderZones();
drawComplaints();
renderReports();
updateStats();

setTimeout(() => {
  map.invalidateSize();
}, 300);
