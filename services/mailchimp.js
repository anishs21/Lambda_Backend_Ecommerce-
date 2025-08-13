const Mailchimp = require('mailchimp-api-v3');
const keys = require('../config/keys');

let mailchimp = null;
let listKey = null;

class MailchimpService {
  async init() {
    try {
      const secrets = await keys.getSecrets();
      if (secrets.MAILCHIMP_KEY && secrets.MAILCHIMP_LIST_KEY) {
        listKey = secrets.MAILCHIMP_LIST_KEY;
        return new Mailchimp(secrets.MAILCHIMP_KEY);
      }
      console.warn('Missing mailchimp keys');
      return null;
    } catch (error) {
      console.warn('Error initializing mailchimp:', error);
      return null;
    }
  }
}

exports.subscribeToNewsletter = async email => {
  try {
    if (!mailchimp) {
      mailchimp = await new MailchimpService().init();
    }
    if (!mailchimp || !listKey) {
      return { error: 'Mailchimp not configured' };
    }
    return await mailchimp.post(`lists/${listKey}/members`, {
      email_address: email,
      status: 'subscribed'
    });
  } catch (error) {
    return error;
  }
};
