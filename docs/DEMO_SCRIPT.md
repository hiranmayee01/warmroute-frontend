# Demo script — target 2 minutes 40 seconds
Record the actual deployed application in a browser; don't use a mocked AWS label or claim real-world results. Reset sample before recording.

| Time | On screen | Narration prompt |
|---|---|---|
| 0:00–0:22 | Overview of the sample collection | "We are The Rising Stars. During a winter donation drive, the challenge isn't only collecting more clothes; it's getting the right sizes to complete family kits. WarmRoute helps coordinators do exactly that." |
| 0:22–0:44 | Inventory and family requirements | "We enter each item and size, including zero stock, and the clothing required for each anonymous family. A coordinator can flag urgent requests." Show current input screens briefly. |
| 0:44–1:15 | Packing Plan, baseline bars and B/C kits | "For this fictional collection, packing requests in arrival order finishes Family A. WarmRoute evaluates feasible combinations and finds two complete kits with the same stock, for B and C. It protects priority requests first." |
| 1:15–1:43 | Donation comparison, large sweater vs blanket | "Instead of asking for any donation, it recalculates what each extra item would change. One more blanket doesn't improve the result, but one large sweater lets us pack three complete kits." |
| 1:43–2:03 | Record one received, confirm three kits, history, refresh | "When that sweater is received, the plan updates. Confirming the three kits deducts the stock and saves the packing history." Refresh and show the saved record. This is a sample simulation. |
| 2:03–2:30 | Real AWS URL, AWS console Lambda and DynamoDB table, health endpoint | "This application uses Amazon API Gateway and a Python AWS Lambda function. The same function serves the web app and computes the plan. DynamoDB persists workspaces, so revisions and packing records are not just temporary browser data." Show actual deployed resources without exposing keys or sensitive data. |
| 2:30–2:40 | Dashboard or packing history | "WarmRoute turns stock and family needs into actionable packing and donation decisions. Thank you." |

Only say what the recorded application proves. Keep final video below three minutes and omit the AWS section's claims until the deployment succeeds.

## Local AWS fallback
When cloud activation is unavailable, record the application at port 8766. Replace the 2:03–2:30 segment with a view of the "AWS Chalice · local" status, the running Chalice terminal and /api/health output. Say: "We use AWS Chalice, an open-source serverless framework, to run our application API locally. It routes the inventory, family requirements, donation and packing requests to our allocation engine. SQLite persists the workspaces. We designed a separate cloud deployment with Lambda, API Gateway and DynamoDB, but AWS service activation prevented the live deployment." Do not describe local execution as a deployed AWS cloud service.
