/**
 * Instructions for setting up the Google Sheet Backend:
 * 
 * 1. Create a new Google Sheet at https://sheets.google.com "365 Cars Leads"
 * 2. In row 1, add these headers in columns A through E:
 *    Date | Name | Phone | Car Info | Message
 * 3. Go to Extensions > Apps Script
 * 4. Delete the empty function and paste ALL of the code below
 * 5. Click Save (Disk icon)
 * 6. Click the blue "Deploy" button at the top right > "New deployment"
 * 7. Select type: "Web app"
 * 8. Details:
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"  <-- IMPORTANT
 * 9. Click Deploy and AUTHORIZE access when prompted
 * 10. Copy the resulting "Web app URL" 
 * 11. Paste that URL into the "Web App URL" field in your 365 Cars Admin Panel and click Save.
 */

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  
  // Create a JSON response builder
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  
  try {
    // Parse the JSON data sent from the website
    var data = JSON.parse(e.postData.contents);
    
    // Append the row to the active sheet
    sheet.appendRow([
      new Date().toISOString(), // Date
      data.name || "",          // Name
      data.phone || "",         // Phone
      data.car || "",           // Car Info
      data.message || ""        // Message
    ]);
    
    output.setContent(JSON.stringify({
      result: "success",
      message: "Lead added to sheet successfully."
    }));
  } catch (error) {
    output.setContent(JSON.stringify({
      result: "error",
      message: error.toString()
    }));
  }
  
  return output;
}

// Optional GET handler if you want the Admin Panel to fetch recent leads
function doGet(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = sheet.getDataRange().getValues();
  
  // Assuming row 1 is headers: Date, Name, Phone, Car Info, Message
  var leads = [];
  
  // Read from the most recent (bottom) avoiding header (index 0)
  // Limit to last 50 for speed
  var limit = Math.max(1, data.length - 50);
  
  for (var i = data.length - 1; i >= limit; i--) {
    leads.push({
      date: data[i][0],
      name: data[i][1],
      phone: data[i][2],
      car: data[i][3],
      message: data[i][4]
    });
  }
  
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  output.setContent(JSON.stringify(leads));
  return output;
}
