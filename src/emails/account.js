const sgMail = require('@sendgrid/mail')

sgMail.setApiKey(process.env.SENDGRID_API_KEY) // Set the SendGrid API key

const sendWelcomeEmail = (email, name) => {
    sgMail.send({
        to: email,
        from: 'graemenelson95@gmail.com',
        subject: 'Thanks for joining in!',
        text: `Welcome to the app, ${name}. Let me know how you get along with the app.`,
        html: "<h1>Welcome to the app!</h1><p>Let me know how you get along with the app.</p>"
    })
}

const sendCancelationEmail = (email, name) => {
    sgMail.send({
        to: email,
        from: 'graemenelson95@gmail.com',
        subject: 'Sorry to see you go!',
        text: `Goodbye, ${name}. I hope to see you back sometime soon.`,
        html: "<h1>Goodbye!</h1><p>I hope to see you back sometime soon.</p>"
    })
}

module.exports = {
    sendWelcomeEmail,
    sendCancelationEmail
}