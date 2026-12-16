# SubShare OAU backend

These four n8n workflows power the [SubShare OAU sandbox demo](https://usesubshare.netlify.app/). Each JSON file imports as a separate workflow.

| Workflow | Trigger | What it does |
| --- | --- | --- |
| [Create Room](create-room.json) | POST /subshare/create-room | Validates the bill and group size, creates a room ID and saves the room. |
| [Get Room](get-room.json) | GET /subshare/room | Reads the room and payment records to calculate progress and list confirmed contributors. |
| [Start Checkout](start-checkout.json) | POST /subshare/start-checkout | Checks for previous payments, prepares the share and requests a Novac checkout link. |
| [Verify Payment](verify-payment.json) | POST /subshare/payment-webhook | Checks the reference with Novac before updating the matching payment. |

## How a contribution counts

For a ₦25,000 bill shared by four students, each payment must match 625,000 kobo. The browser redirect brings the contributor back to the room. The webhook triggers a separate server-side verification request.

The verification node requires a successful API response, successful payment status, matching transaction references, NGN currency, test environment, exact amount and a pending payment record. Only then does it mark the row PAID and record the payment time. The next room refresh reflects the verified contribution.

## Configure a sandbox copy

1. Import each JSON into n8n. The exports start inactive and omit pinned data and credential references.
2. Create two Google Sheets tabs with the headers below. Replace YOUR_SPREADSHEET_ID in every Sheets node and connect Google Sheets OAuth2 credentials.
3. Configure Novac sandbox Custom Auth credentials on both HTTP Request nodes. Set returnPage in Initiate NOVAC to your own frontend address.
4. Point the frontend at your n8n webhook base. Activate the workflows and register the Verify Payment production webhook URL in Novac test mode.

### Rooms

`room_id, bill_title, total_amount_kobo, member_count, currency, novac_split_reference, created_at`

### Payments

`transaction_reference, room_id, member_name, member_email, expected_amount_kobo, currency, status, checkout_url, created_at, paid_at`
