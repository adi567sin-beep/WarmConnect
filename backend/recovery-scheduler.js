const {
    RepairFunction: { RECOVERY_TOKEN }
} = require("./recovery-env.local.json");

const API_URL = "http://127.0.0.1:3000/repair";

const INTERVAL = 60 * 1000;

async function runRecovery() {

    try {

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${RECOVERY_TOKEN}`
            },

            body: JSON.stringify({}),

            signal: AbortSignal.timeout(60000)

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Recovery check failed"
            );

        }

        console.log(
            `[${new Date().toLocaleString()}] Recovery check completed`
        );

        console.log({

            expiredTasks: data.expiredTasks,

            recoveredTasks: data.recoveredTasks,

            releasedQuantity: data.releasedQuantity,

            replacementTasks: data.replacementTasksCreated

        });

    } catch (error) {

        console.error("Recovery error:", error.message);

    } finally {

        setTimeout(runRecovery, INTERVAL);

    }

}

console.log("WarmConnect Secure Recovery Scheduler Started");

console.log("Recovery interval: 60 seconds");

runRecovery();
