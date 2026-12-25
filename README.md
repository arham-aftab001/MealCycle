# MeadCycle

A food rescue website that connects food donors with volunteers.

## How to run
1. Install Node.js 22.13 or newer (LTS).
2. Open a terminal in the project folder and run: `npm install`
3. Run `npm start`, then open http://localhost:3000
4. On the first start, the admin email and password are printed in the terminal. Save them, because they are shown only once.

## Database
Data is stored in `database/meadcycle.db`.
To reset it, stop the server and delete this file. This erases all accounts and donations.

## Demo flow
1. Register a donor account and a volunteer account. Volunteers are verified automatically.
2. The donor adds a food donation.
3. The volunteer accepts it, marks it as collected, then marks it as delivered.
4. The admin can view users and messages, and can remove or restore a user's verification.

Only one account can be logged in per browser session. To use two accounts at once, open the second one in an incognito window.

## Food safety rules
- The pickup deadline must be within 2 hours of cooking.
- Delivery cannot be marked more than 4 hours after cooking.