// Deployed as a Google Apps Script web app (Execute as: Me, Access: Anyone).
// It serves two things from one spreadsheet:
//
//   - RSVPs, appended to "Sheet1" (the original invitation form).
//   - Wishes for the story page, appended to "Wishes" (created on first use).
//     A wish is shown on the site only once its "Approved" box is ticked.
//
// After changing this file, deploy a NEW VERSION of the existing web app
// (Deploy > Manage deployments > Edit > Version: New version). The URL stays
// the same, so NEXT_PUBLIC_GOOGLE_SCRIPT_URL does not change.

const SHEET_NAME = "Sheet1";
const WISHES_SHEET_NAME = "Wishes";
const WISHES_HEADER = ["Timestamp", "Name", "Message", "Approved"];
const MAX_NAME = 60;
const MAX_MESSAGE = 300;
const MAX_WISHES_SHOWN = 50;
// A burst guard, not a quota: more than this many wishes inside an hour is
// treated as spam and dropped.
const MAX_WISHES_PER_HOUR = 40;
const CACHE_KEY = "approved-wishes";
const CACHE_SECONDS = 60;

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (data.type === "wish") {
      return saveWish(data);
    }

    const sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName(SHEET_NAME);

    if (!sheet) {
      throw new Error(`Sheet "${SHEET_NAME}" not found`);
    }

    sheet.appendRow([
      data.timestamp ? new Date(data.timestamp) : new Date(),
      typeof data.name === "string" ? data.name : "",
      data.attendingHaldi === true ? "Yes" : "No",
      data.attendingWedding === true ? "Yes" : "No",
      data.attendingReception === true ? "Yes" : "No",
      data.declined === true ? "Yes" : "No",
      typeof data.travelNotes === "string" ? data.travelNotes : ""
    ]);

    return json({ success: true });
  } catch (error) {
    return json({ success: false, error: error.message });
  }
}

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.action === "wishes") {
      return json({ success: true, wishes: approvedWishes() });
    }

    return json({ success: true });
  } catch (error) {
    return json({ success: false, error: error.message });
  }
}

// Collapses whitespace, strips control characters and caps the length. A cell
// that starts with = + - or @ is prefixed so Sheets stores it as text rather
// than evaluating it as a formula.
function clean(value, max) {
  if (typeof value !== "string") return "";

  let text = value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

  if (/^[=+\-@]/.test(text)) {
    text = "'" + text;
  }

  return text;
}

function getWishesSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(WISHES_SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(WISHES_SHEET_NAME);
    sheet.appendRow(WISHES_HEADER);
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function saveWish(data) {
  // The form has a hidden field that people never fill in and bots do.
  if (typeof data.website === "string" && data.website) {
    return json({ success: true });
  }

  const name = clean(data.name, MAX_NAME);
  const message = clean(data.message, MAX_MESSAGE);
  if (!name || !message) {
    throw new Error("A name and a message are required");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const sheet = getWishesSheet();
    const lastRow = sheet.getLastRow();

    if (lastRow > 1) {
      const firstRecent = Math.max(2, lastRow - MAX_WISHES_PER_HOUR + 1);
      const recent = sheet
        .getRange(firstRecent, 1, lastRow - firstRecent + 1, 3)
        .getValues();
      const hourAgo = Date.now() - 60 * 60 * 1000;
      const inLastHour = recent.filter(function (row) {
        return row[0] instanceof Date && row[0].getTime() > hourAgo;
      });

      if (inLastHour.length >= MAX_WISHES_PER_HOUR) {
        throw new Error("Too many wishes right now");
      }

      const duplicate = recent.some(function (row) {
        return row[1] === name && row[2] === message;
      });
      if (duplicate) {
        return json({ success: true });
      }
    }

    sheet.appendRow([new Date(), name, message, false]);
    sheet.getRange(sheet.getLastRow(), 4).insertCheckboxes();
  } finally {
    lock.releaseLock();
  }

  return json({ success: true });
}

function isApproved(value) {
  return value === true || String(value).trim().toLowerCase() === "yes";
}

function approvedWishes() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(CACHE_KEY);
  if (cached) return JSON.parse(cached);

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(WISHES_SHEET_NAME);
  const lastRow = sheet ? sheet.getLastRow() : 0;
  const wishes = [];

  if (sheet && lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();

    for (let index = rows.length - 1; index >= 0; index--) {
      const row = rows[index];
      if (!isApproved(row[3])) continue;

      wishes.push({
        name: String(row[1]).replace(/^'/, ""),
        message: String(row[2]).replace(/^'/, "")
      });
      if (wishes.length >= MAX_WISHES_SHOWN) break;
    }
  }

  cache.put(CACHE_KEY, JSON.stringify(wishes), CACHE_SECONDS);
  return wishes;
}
