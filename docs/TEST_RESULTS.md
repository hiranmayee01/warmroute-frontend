# Verification results

Tested locally on 20 December 2026:

- TypeScript compilation and Vite production build: PASS.
- ESLint: PASS.
- Six backend unit tests: PASS (demo, priority, packing, validation, ties, storage isolation and stale writes).
- 250 random small allocation cases compared against an independent exhaustive reference: PASS.
- A 12-family/60-item stress case including all 60 one-unit donation comparisons: completed in roughly 1 second on the test machine; actual cloud runtime may differ.
- HTTP smoke test against SQLite backend: PASS (read, receive, pack, reload, persistence).
- Real Chromium browser workflow: PASS (sample plan, donation, confirmed kits, CSV download, page reload, blank workspace, invalid quantity validation, custom inventory and family request, mobile layout with no horizontal page overflow).
- AWS deployment bundle generated; CloudFormation JSON parsed; Bash script syntax checked: PASS.

Live AWS deployment and permissions were not tested because no authenticated AWS cloud account was available in the development environment. The deploy script runs an HTTP smoke test against the actual DynamoDB-backed URL after provisioning. Verify this before submission.

For an optional repeatable browser test, start the local server with a disposable SQLite database, install Playwright and its Chromium browser in a local test environment, and run `python tests/browser_workflow.py`. The test edits only a fresh browser workspace. Set CHROMIUM_EXECUTABLE if using an existing Chromium executable. The ordinary application has no Playwright dependency.

## AWS Chalice fallback verification
- Chalice v1.34.0 installed in a separate test environment.
- HTTP smoke test through the actual Chalice local server: PASS.
- Real Chromium workflow, including stock updates, packing, CSV download, reload, input validation, custom requests and responsive layout through Chalice: PASS.
- Health endpoint verified framework=aws-chalice, mode=local, storage=sqlite.
- No AWS cloud services are needed for this local mode. Live cloud deployment remains unverified.
