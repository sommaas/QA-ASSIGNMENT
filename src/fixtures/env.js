// Configuration from .env. No URL, email or password is written anywhere else.
require('dotenv').config({ quiet: true });

function need(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} in .env (see .env.example)`);
  return value;
}
const buggy = process.env.TARGET === 'buggy'; // task B9: run the suite against the buggy version

module.exports = {
  target: buggy ? 'buggy' : 'normal',
  baseURL: need(buggy ? 'BUGGY_BASE_URL' : 'BASE_URL').replace(/\/$/, ''),
  apiURL: need(buggy ? 'BUGGY_API_URL' : 'API_URL').replace(/\/$/, ''),
  user: { email: need('USER_EMAIL'), password: need('USER_PASSWORD'), firstName: need('USER_FIRST_NAME'), lastName: need('USER_LAST_NAME') },
  admin: { email: need('ADMIN_EMAIL'), password: need('ADMIN_PASSWORD') },
};
