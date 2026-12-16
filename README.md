# SubShare OAU

Split the cost, send one link and see who's paid.

[Try SubShare OAU](https://usesubshare.netlify.app/)

## The overlooked campus problem

Every shared expense creates an unpaid accountant.

One student has to calculate everyone's share, collect
transfers, verify payment screenshots, chase outstanding
contributions and keep everyone updated.

When the next bill arrives, the entire process starts again.

Across OAU, this happens with cooking gas refills,
internet subscriptions, hostel utilities, group printing
and departmental contributions.

## What students told us

We surveyed 23 students about shared expenses.

- 82.6% split bills at least occasionally.
- 52.2% identified chasing payments or the awkwardness
  of reminders as their biggest challenge.
- 47.8% rated organising group payments 4 or 5 out of 5
  for stress.
- 65.2% expressed interest in a shared payment link,
  including those who wanted speed and no app download.

## How SubShare works

Imagine four OAU students sharing a ₦25,000 monthly
Airtel ODU internet subscription.

Each student owes ₦6,250.

1. One roommate creates a payment room.
2. They share a single link through WhatsApp.
3. Each roommate pays their share through Novac.
4. SubShare verifies each payment automatically.
5. Everyone can see the collection progress.

Three payments confirmed?

₦18,750 collected. ₦6,250 outstanding.

Everyone knows where the collection stands without
requesting a single payment screenshot.

## Features

- Automatic bill splitting
- Shareable payment rooms
- WhatsApp sharing and reminders
- Automatically updated contribution progress
- Server-side payment verification
- Duplicate payment checks
- No account creation or app installation required

## Technology

| Component | Technology |
|-----------|------------|
| Frontend | HTML, CSS, Vanilla JavaScript |
| Backend | n8n |
| Data storage | Google Sheets |
| Payments | Novac Payment API |
| Hosting | Netlify and Render |

## Novac Integration

SubShare uses Novac Checkout to initiate individual
payments. Payment webhooks trigger server-side
transaction verification before a contribution
is marked as paid.

The payment integration runs in Novac Sandbox.

## Why it matters

A single student can belong to several payment
groups simultaneously, from roommates sharing
internet to classmates printing laboratory manuals.

SubShare gives every group a shared record of
who has paid and how much remains.

Built for the GDG OAU Builders Jam 2026.
