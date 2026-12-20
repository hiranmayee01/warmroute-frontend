# WarmRoute

**The Rising Stars — Siddanth S and Hiranmayee | AWS Winter Hacks 2026**

WarmRoute helps a donation-drive coordinator allocate size-specific winter clothing and blankets, compare which next donation would unlock the most complete kits, and record packed kits. The default collection is illustrative, not an actual NGO pilot.

## Quick start (Windows)

The submission ZIP includes a built frontend. Extract the ZIP, open the extracted `WarmRoute` folder in VS Code, and run in its terminal:

```powershell
py backend/local_server.py
```

Open **http://127.0.0.1:8765**. Python 3.12+ is recommended. If `py` is unavailable, try `python backend/local_server.py`. Keep the terminal open.

For development or cloning the public repository, install Node.js and Python and build first:

```sh
npm ci
npm run build
python backend/local_server.py
```

The local service uses SQLite and persists each browser workspace. To edit the React frontend with hot reload, leave the Python process running and start `npm run dev` in a second terminal.

## AWS Chalice local mode (no cloud account required)

The AWS-created, Apache-2.0 licensed [Chalice framework](https://github.com/aws/chalice) runs the actual WarmRoute HTTP routes locally. This mode uses SQLite for storage and does not call paid AWS services, use credentials, or require Docker. It is distinct from the original Python-only preview and the separate Lambda/DynamoDB cloud deployment.

From the extracted WarmRoute folder in Windows PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r aws-local/requirements.txt
.\.venv\Scripts\python.exe aws-local/start.py
```

Open **http://127.0.0.1:8766**. The dashboard identifies **AWS Chalice · local**. The health endpoint at http://127.0.0.1:8766/api/health identifies the Chalice framework and SQLite storage. The local server listens only on the host computer. Verify the workflow, record a demo, and disclose that this is local-mode execution. AWS Cloud deployment is optional under the supplied hackathon theme reference; confirm any track-specific requirements.

## Deploy to AWS

Requires an AWS cloud account with permission to create IAM roles, Lambda, DynamoDB, API Gateway, CloudWatch Logs, S3 and CloudFormation. A Builder Center sign-in alone is not a cloud account. AWS usage is subject to the account's free-plan or credit eligibility and service pricing.

1. Sign into the [AWS console](https://console.aws.amazon.com/), select a CloudShell-supported region and open **CloudShell**.
2. Upload `WarmRoute_Complete.zip` using CloudShell's Actions → Upload file.
3. In CloudShell run:

```bash
unzip -o WarmRoute_Complete.zip
cd WarmRoute
bash deploy-aws.sh
```

The script stages the Lambda ZIP in a private S3 artifact bucket, deploys CloudFormation, and prints the HTTPS URL and health response. It uses the current CloudShell region (fallback Mumbai, `ap-south-1`). No API keys need to be placed in frontend code. If a deployment fails, inspect CloudFormation stack events and rerun after resolving the reported problem.

AWS architecture: **Browser → Amazon API Gateway HTTP API → AWS Lambda → DynamoDB**. Lambda serves the built frontend and the same JSON API over HTTPS. A private Amazon S3 bucket holds the deployment ZIP. IAM limits Lambda's DynamoDB permissions to its own table; CloudWatch Logs has seven-day retention. This lightweight hosting choice removes a separate hosting provisioning step.

A real deployment is confirmed when the deployed website loads, shows **AWS connected**, and changes survive reload. `/api/health` returns the backend type. Local operation uses the identical engine but SQLite and is clearly labelled.

### Cleanup after judging

Deleting the CloudFormation stack removes the application and its table, including workspace records. Export packing history first and preserve the submission until judging is complete. The separate S3 artifact bucket remains; remove its objects and bucket through the console only when the deployment is no longer needed.

## Demo flow

1. Default demo: three blankets, one medium sweater, one child sweater, zero large sweaters. Four equal-priority family requests. Arrival-order packing can finish Family A only; the exact plan finishes B and C.
2. Compare possible donations: a large sweater takes complete kits from 2 to 3, another blanket takes 2 to 2. All calculations are recomputed by the backend.
3. Record an actual large sweater arrival. The plan becomes B, C and D.
4. Confirm the three packed kits. Stock falls to zero, A stays pending, and packing history contains B, C and D. Refresh to verify persistence.
5. Export history as CSV. Reset sample when ready to demonstrate again, or start an empty workspace to create custom records.

## Allocation and limitations

The algorithm considers every feasible subset of up to 12 pending requests (4,096 subsets). It maximises the number of complete priority kits, then the overall number of complete kits. The earlier request wins ties. Priority is a coordinator decision. A first-come-first-served benchmark is also calculated, and a comparison recomputes the optimal plan for one additional unit of every relevant item type.

A suggestion does not deduct inventory. Confirmation validates the selected kits against the current optimal plan and deducts stock atomically. Writes use a version check (SQLite or DynamoDB), preventing stale saves and accidental duplicate confirmations. Packed records preserve item names and sizes as a snapshot. Missing-item lists describe shortages after the recommended packing plan, rather than all requested items.

This build supports 60 distinct stock entries, 12 pending requests, quantities of up to 10,000 and 200 historical kits, subject to the 280 KB workspace cap. Larger workloads require a different optimiser and data design. The workspace is isolated via an unguessable browser-local key sent in a header, not a production organisation authentication system. Do not enter personal data. Clearing browser storage creates a new workspace. The app is a self-contained working collection tool, not a verified field deployment.

## Tests

```sh
cd backend
python -m unittest -v
```

Run `npm run build` and `npm run lint` from the project root.

## Team and tools

Hiranmayee developed the initial React/TypeScript frontend, inventory and request forms, sample data and dashboard in the original repository. Siddanth led project planning and completion, including allocation logic, AWS backend, integration and validation with AI assistance. ChatGPT was used to guide coding and project development; disclose other AI tools if actually used. React, Vite and their package dependencies are listed in package.json and package-lock.json. See package metadata for licences.

## References

- Goonj winter campaign: https://goonj.org/wp-content/uploads/2023/11/ODZ-FAQ-2023-1.pdf
- AWS Lambda and API Gateway: https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html
- AWS DynamoDB conditional writes: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html
- Winter Hacks rules: https://www.wemakedevs.org/aws/winter/rules

## Submission materials

See `docs/SUBMISSION.md` for the draft writeup and submission checklist, `docs/DEMO_SCRIPT.md` for the under-three-minute recording guide, and `docs/TEST_RESULTS.md` for tested features and remaining cloud verification. To repeat the HTTP smoke check locally, run `python infra/smoke.py http://127.0.0.1:8765 --storage sqlite` while the local server is open. The deployment script automatically tests the live AWS endpoint after provisioning.
