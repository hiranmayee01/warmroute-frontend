# WarmRoute — submission draft

**Team:** The Rising Stars (Siddanth S and Hiranmayee)

## Problem
During a winter-clothing drive, a volunteer can have enough items overall but still lack the right size to finish a family's kit. Packing strictly in arrival order can also reduce the number of complete kits that the same stock can provide.

## Solution
WarmRoute records size-specific inventory and anonymous family requirements. An exact bounded allocation engine prioritises urgent requests, then maximises complete kits, and compares the result with an arrival-order baseline. A donation comparison recalculates the plan with one extra unit of each relevant item so the coordinator can request the most useful donation. Confirming a kit updates stock, records the packed items and lets the coordinator export a CSV.

## AWS
The deployment runs a Python backend in AWS Lambda, serves the React frontend and JSON API via API Gateway, and stores versioned workspaces in DynamoDB. A private S3 bucket stages the deployment artifact; CloudFormation provisions the stack; AWS IAM limits data access, and CloudWatch Logs records service logs.

**If cloud activation is unavailable:** replace the AWS paragraph above with: "WarmRoute runs its HTTP API using AWS Chalice, an open-source serverless framework. The allocation engine is invoked through Chalice's local server, and SQLite persists workspaces. The application includes a separate CloudFormation configuration for future Lambda, API Gateway and DynamoDB deployment. Cloud deployment was not completed due to AWS account service activation." Demonstrate the running Chalice endpoint and its health response. Do not claim live cloud resources unless verified.

## Evidence and scope
In the fictional four-family example, arrival-order packing completes one kit while the same inventory can complete two kits with the optimizer. Adding one large sweater increases the optimal count to three. These are reproducible sample results, not measured impact from a real relief campaign. Priority choices are made by the operator, and this release targets a small drive with at most 12 pending family requests. Workspaces are browser-isolated, not a production organisation-level login system.

## Credits and disclosure
Hiranmayee created the initial frontend and forms in the team's repository. Siddanth led planning, completion, integration and testing. ChatGPT supported planning and code generation, debugging and documentation. List any additional AI tools used by either teammate truthfully. The project uses public React, TypeScript and Vite dependencies, with licences in package metadata. The original team commit should remain in the submitted repository's history.

## Submission checklist
- [ ] Confirm each teammate's hackathon check-in and eligibility.
- [ ] Push the new code to the original team repo; preserve original commits and ensure all project work is within the event window.
- [ ] Confirm the team agrees to make the repo public and review it for secrets first.
- [ ] Verify the deployed AWS site, or verify the running AWS Chalice local-mode site if the cloud account cannot be activated.
- [ ] Record a real demo of less than three minutes, showing working AWS integration.
- [ ] Upload public or unlisted YouTube video; test both repository and video while signed out.
- [ ] Include the live URL (if deployed), public repository URL, and video URL in the official submission form. Submit before the event's displayed deadline.
