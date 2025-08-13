const Mailgun = require('mailgun-js');
const template = require('../config/template');
const keys = require('../config/keys');

let mailgun = null;
let sender = null;

class MailgunService {
  async init() {
    try {
      const secrets = await keys.getSecrets();
      if (secrets.MAILGUN_KEY && secrets.MAILGUN_DOMAIN && secrets.MAILGUN_EMAIL_SENDER) {
        sender = secrets.MAILGUN_EMAIL_SENDER;
        return new Mailgun({
          apiKey: secrets.MAILGUN_KEY,
          domain: secrets.MAILGUN_DOMAIN
        });
      }
      console.warn('Missing mailgun keys');
      return null;
    } catch (error) {
      console.warn('Error initializing mailgun:', error);
      return null;
    }
  }
}

exports.sendEmail = async (email, type, host, data) => {
  try {
    if (!mailgun) {
      mailgun = await new MailgunService().init();
    }
    if (!mailgun || !sender) {
      return { error: 'Mailgun not configured' };
    }
    
    const message = prepareTemplate(type, host, data);

    const config = {
      from: `MERN Store! <${sender}>`,
      to: email,
      subject: message.subject,
      text: message.text
    };

    return await mailgun.messages().send(config);
  } catch (error) {
    return error;
  }
};

const prepareTemplate = (type, host, data) => {
  let message;

  switch (type) {
    case 'reset':
      message = template.resetEmail(host, data);
      break;

    case 'reset-confirmation':
      message = template.confirmResetPasswordEmail();
      break;

    case 'signup':
      message = template.signupEmail(data);
      break;

    case 'merchant-signup':
      message = template.merchantSignup(host, data);
      break;

    case 'merchant-welcome':
      message = template.merchantWelcome(data);
      break;

    case 'newsletter-subscription':
      message = template.newsletterSubscriptionEmail();
      break;

    case 'contact':
      message = template.contactEmail();
      break;

    case 'merchant-application':
      message = template.merchantApplicationEmail();
      break;

    case 'merchant-deactivate-account':
      message = template.merchantDeactivateAccount();
      break;

    case 'order-confirmation':
      message = template.orderConfirmationEmail(data);
      break;

    default:
      message = '';
  }

  return message;
};
