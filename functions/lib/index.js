import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';
import cors from 'cors';
admin.initializeApp();
const db = admin.firestore();
const corsHandler = cors({ origin: true });
// Note: In production, store the API key in Firebase Secret Manager or config
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'mock-api-key',
});
// Middleware to check Firebase Auth
const authenticate = async (req, res, next) => {
    if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer ')) {
        res.status(403).send('Unauthorized');
        return;
    }
    const idToken = req.headers.authorization.split('Bearer ')[1];
    try {
        const decodedIdToken = await admin.auth().verifyIdToken(idToken);
        req.user = decodedIdToken;
        next();
        return;
    }
    catch (error) {
        res.status(403).send('Unauthorized');
        return;
    }
};
// 1. Function to generate authentic birthday messages
export const generateMessage = functions.https.onRequest((req, res) => {
    corsHandler(req, res, () => {
        authenticate(req, res, async () => {
            if (req.method !== 'POST') {
                res.status(405).send('Method Not Allowed');
                return;
            }
            const { name, keywords } = req.body;
            if (!name || !keywords) {
                res.status(400).send('Name and keywords are required');
                return;
            }
            try {
                const prompt = `Schrijf een authentiek, persoonlijk en uniek verjaardagsbericht in het Nederlands voor ${name}. Gebruik de volgende steekwoorden/insteek: ${keywords}. Hou het redelijk kort (max 3-4 zinnen).`;
                // Mock response for tests if no real key is set, or if running locally without key
                if (!process.env.OPENAI_API_KEY) {
                    res.status(200).json({ message: `Gefeliciteerd ${name}! (Dit is een mock bericht gebaseerd op: ${keywords})` });
                    return;
                }
                const completion = await openai.chat.completions.create({
                    messages: [{ role: 'user', content: prompt }],
                    model: 'gpt-3.5-turbo',
                });
                const generatedMessage = completion.choices[0]?.message?.content?.trim();
                res.status(200).json({ message: generatedMessage });
            }
            catch (error) {
                console.error('Error calling OpenAI API:', error);
                res.status(500).send('Internal Server Error');
            }
        });
    });
});
// 2. Scheduled Function to check for birthdays today and send push notifications
export const checkBirthdaysAndNotify = functions.pubsub.schedule('every day 08:00').timeZone('Europe/Amsterdam').onRun(async (context) => {
    const today = new Date();
    // Simplified formatting to MM-DD for comparison
    const todayStr = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    try {
        // We would need to iterate through all users and their birthdays
        // This is a simplified example
        const usersSnapshot = await db.collection('users').get();
        for (const userDoc of usersSnapshot.docs) {
            const pushToken = userDoc.data().pushToken;
            if (!pushToken)
                continue;
            const birthdaysSnapshot = await userDoc.ref.collection('birthdays').get();
            const birthdaysToday = birthdaysSnapshot.docs.filter((doc) => {
                const date = doc.data().date; // Assuming YYYY-MM-DD
                return date.endsWith(todayStr);
            });
            if (birthdaysToday.length > 0) {
                const names = birthdaysToday.map((doc) => doc.data().name).join(' en ');
                // Send push notification via Expo Push API or Firebase Cloud Messaging
                // Simplified FCM example:
                const message = {
                    notification: {
                        title: 'Verjaardags Herinnering!',
                        body: `Vergeet niet om ${names} te feliciteren vandaag!`,
                    },
                    token: pushToken,
                };
                await admin.messaging().send(message);
                console.log(`Sent notification to ${userDoc.id} for ${names}`);
            }
        }
    }
    catch (error) {
        console.error('Error in scheduled function:', error);
    }
});
