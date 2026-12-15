'use strict';

const api = 'https://abduln8n.onrender.com/webhook/subshare/';
const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const roomId = params.get('room');
const returning = params.has('ref') || params.has('reference');
const currency = new Intl.NumberFormat('en-NG', {
  style: 'currency', currency: 'NGN', minimumFractionDigits: 2
});
const money = kobo => currency.format(kobo / 100);
const range = (base, extra) => extra ? money(base) + ' – ' + money(base + 1) : money(base);

async function request(path, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 75000);
  try {
    const options = {signal: controller.signal, cache: 'no-store'};
    if (body) {
      options.method = 'POST';
      options.headers = {'Content-Type': 'application/json'};
      options.body = JSON.stringify(body);
    }
    const response = await fetch(api + path, options);
    const data = await response.json().catch(error => {
      if (controller.signal.aborted) throw error;
      return null;
    });
    return {status: response.status, data};
  } finally {
    clearTimeout(timeout);
  }
}

function setLink(path) {
  const url = new URL(path, location.href);
  byId('link').value = url.href;
  byId('open').href = url.href;
}

byId('copy').onclick = async () => {
  const link = byId('link');
  try {
    await navigator.clipboard.writeText(link.value);
    byId('copied').textContent = 'Link copied.';
  } catch {
    link.focus();
    link.select();
    byId('copied').textContent = 'Press and hold the selected link to copy it.';
  }
};

const preview = byId('preview');
const prepare = byId('prepare');
const message = byId('message');
const feedback = byId('feedback');
let preparing = false;

function paymentSummary(data) {
  const {member_count: count, paid_count: paid, base_share_kobo: base,
    extra_kobo_shares: extra, total_amount_kobo: total} = data;
  // Older rooms can include one-kobo adjustments. Get Room doesn't say who paid extra.
  const minimum = paid * base + Math.max(0, extra - (count - paid));
  const maximum = paid * base + Math.min(extra, paid);
  const format = (low, high) => low === high ? money(low) : money(low) + ' – ' + money(high);
  return {
    collected: format(minimum, maximum),
    remaining: format(total - maximum, total - minimum),
    share: range(base, extra)
  };
}

function showMessage(title, total, count, paid = null, summary = null) {
  const lines = [title + ' is ' + money(total) + ' for ' + count + ' people.'];
  if (paid !== null) {
    const left = count - paid;
    lines.push(summary.collected + ' collected. ' + summary.remaining + ' remaining.');
    lines.push(paid + ' of ' + count + ' shares confirmed. ' + left +
      (left === 1 ? ' share left.' : ' shares left.'));
    lines.push('If you haven’t paid yet, please contribute your share (' + summary.share + ') here:');
    lines.push(byId('link').value);
  } else {
    lines.push('Pay and check progress here: ' + byId('link').value);
  }
  const text = lines.join('\n');
  if (message.value !== text) {
    message.value = text;
    feedback.textContent = '';
  }
  preview.hidden = false;
  prepare.hidden = true;
  byId('send').hidden = typeof navigator.share !== 'function';
  byId('send').textContent = paid === null ? 'Share bill' : 'Share reminder';
}

byId('send').onclick = async () => {
  feedback.textContent = '';
  try {
    await navigator.share({text: message.value});
  } catch (error) {
    if (error.name !== 'AbortError') feedback.textContent = 'Sharing unavailable. Copy the message instead.';
  }
};

byId('copyMessage').onclick = async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    feedback.textContent = 'Message copied.';
  } catch {
    message.focus();
    message.select();
    feedback.textContent = 'Press and hold the selected message to copy it.';
  }
};

prepare.onclick = () => {
  preparing = true;
  loadRoom();
};

const amount = byId('amount');
const people = byId('people');
function readAmount() {
  const value = amount.value.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) return;
  const [whole, fraction = ''] = value.replaceAll(',', '').split('.');
  const kobo = Number(whole + fraction.padEnd(2, '0'));
  if (Number.isSafeInteger(kobo) && kobo > 0) return kobo;
}

function updateEstimate() {
  amount.setCustomValidity('');
  const total = readAmount();
  const count = people.valueAsNumber;
  const estimate = byId('estimate');
  const choices = byId('totals');
  choices.replaceChildren();
  choices.hidden = true;
  estimate.textContent = '';
  if (!total || !Number.isInteger(count) || count < 2 || count > 20) return false;

  const step = count * 100;
  const remainder = total % step;
  if (!remainder) {
    estimate.textContent = money(total / count) + ' per person';
    return true;
  }

  estimate.textContent = 'Each share needs to be a whole naira amount. Choose a new total or edit the bill.';
  const lower = total - remainder;
  for (const next of [lower, lower + step]) {
    if (!next || !Number.isSafeInteger(next)) continue;
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.textContent = 'Use ' + money(next) + ' total';
    choice.onclick = () => {
      amount.value = String(next / 100);
      updateEstimate();
      amount.focus();
    };
    choices.append(choice);
  }
  choices.hidden = false;
  return false;
}

byId('create').oninput = updateEstimate;

byId('create').onsubmit = async event => {
  event.preventDefault();
  const button = byId('createSubmit');
  if (button.disabled) return;
  const total = readAmount();
  const count = people.valueAsNumber;
  if (!total) {
    amount.setCustomValidity('Enter a positive amount with up to two decimal places.');
    amount.reportValidity();
    return;
  }
  if (!updateEstimate()) {
    byId('totals').querySelector('button')?.focus();
    return;
  }
  button.disabled = true;
  button.textContent = 'Creating room…';
  byId('createError').textContent = '';
  try {
    const title = byId('bill').value.trim();
    const {status, data} = await request('create-room', {
      bill_title: title,
      total_amount_ngn: Math.floor(total / 100) + '.' + String(total % 100).padStart(2, '0'),
      member_count: count
    });
    if (status === 400 && typeof data?.error === 'string' && data.error.trim()) {
      byId('createError').textContent = data.error;
      return;
    }
    const path = new URL(data?.room_path, location.href);
    if (status !== 201 || !data?.room_id || path.origin !== location.origin ||
        path.searchParams.get('room') !== data.room_id) throw Error();
    setLink(data.room_path);
    byId('create').hidden = true;
    byId('ready').hidden = false;
    showMessage(title, total, count);
    byId('ready').scrollIntoView({block: 'nearest'});
  } catch (error) {
    byId('createError').textContent = error.name === 'AbortError'
      ? 'The server took too long to respond. Room creation couldn’t be confirmed.'
      : 'Couldn’t confirm room creation. Check your connection and bill details.';
  } finally {
    button.disabled = false;
    button.textContent = 'Create Room';
  }
};

let complete = false;
let loading = false;
let timer;
function renderRoom(data) {
  const {paid_count: paid, member_count: count, paid_names: names} = data;
  if (data.room_id !== roomId || !Array.isArray(names) || data.currency !== 'NGN' ||
      ![paid, count, data.base_share_kobo, data.total_amount_kobo, data.extra_kobo_shares]
        .every(Number.isSafeInteger) || count < 1 || paid < 0 || paid > count) throw Error();
  const summary = paymentSummary(data);
  byId('collected').textContent = summary.collected;
  byId('remaining').textContent = summary.remaining;
  complete = paid === count;
  prepare.hidden = complete;
  if (complete) {
    preview.hidden = true;
  } else if (preparing || !preview.hidden) {
    showMessage(data.bill_title, data.total_amount_kobo, count, paid, summary);
  }
  document.title = data.bill_title + ' · SubShare OAU';
  byId('title').textContent = data.bill_title;
  byId('total').textContent = money(data.total_amount_kobo) + ' split between ' + count + ' people';
  byId('shareAmount').textContent = summary.share;
  byId('rounding').textContent = data.extra_kobo_shares
    ? 'Some shares differ by one kobo so the total adds up.' : '';
  byId('count').textContent = paid + ' of ' + count + ' paid';
  byId('progress').max = count;
  byId('progress').value = paid;
  byId('names').replaceChildren(...names.map(name => {
    const item = document.createElement('li');
    item.textContent = name;
    return item;
  }));
  byId('empty').hidden = paid > 0;
  byId('full').hidden = !complete;
  if (complete) byId('checkout').hidden = true;
  byId('pay').hidden = complete || !byId('checkout').hidden;
  byId('details').hidden = false;
}

// A redirect can arrive before the webhook. Refresh the room without attributing
// a change in the shared count to any individual browser.
async function loadRoom(checks = 0) {
  if (loading) return;
  clearTimeout(timer);
  loading = true;
  prepare.disabled = true;
  prepare.textContent = 'Checking progress…';
  preview.inert = true;
  const notice = byId('notice');
  byId('retry').hidden = true;
  byId('refresh').disabled = true;
  notice.textContent = checks ? 'Checking payment status…' : 'Loading room…';
  try {
    const {status, data} = await request('room?room=' + encodeURIComponent(roomId));
    if (status === 404 && data?.error === 'Room not found.') {
      byId('details').hidden = true;
      notice.textContent = 'Room not found. Ask the organiser for the full link.';
      return;
    }
    if (status !== 200) throw Error();
    renderRoom(data);
    notice.textContent = '';
    if (returning && !complete) {
      notice.textContent = checks > 1 ? 'Checking payment status…'
        : 'Check the confirmed names below. If yours is missing, refresh before paying again.';
      if (checks > 1) timer = setTimeout(() => loadRoom(checks - 1), 4000);
    }
  } catch {
    preview.hidden = true;
    prepare.hidden = complete;
    notice.textContent = 'Couldn’t refresh the room. Check your connection and try again.';
    byId('retry').hidden = !byId('details').hidden;
  } finally {
    preparing = false;
    prepare.disabled = false;
    prepare.textContent = 'Share reminder';
    preview.inert = false;
    loading = false;
    byId('refresh').disabled = false;
  }
}

byId('retry').onclick = byId('refresh').onclick = () => loadRoom();
byId('pay').onclick = () => {
  byId('pay').hidden = true;
  byId('checkout').hidden = false;
  byId('member').focus();
};

const submit = byId('checkout').querySelector('button');
function resetCheckout() {
  submit.disabled = false;
  submit.textContent = 'Continue to Novac';
}

byId('checkout').onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled || complete) return;
  clearTimeout(timer);
  submit.disabled = true;
  submit.textContent = 'Opening checkout…';
  const error = byId('checkoutError');
  error.textContent = '';
  try {
    const {status, data} = await request('start-checkout', {
      room_id: roomId,
      member_name: byId('member').value.trim(),
      member_email: byId('email').value.trim()
    });
    const checkoutSucceeded = status === 200 || status === 201;
    if (status === 409) {
      error.textContent = data?.error === 'This email has already paid for this room.'
        ? 'This contributor has already paid their share.'
        : data?.error || 'Check the confirmed names and try again.';
      loadRoom();
    } else if (checkoutSucceeded && data?.checkout_url) {
      const url = new URL(data.checkout_url);
      if (url.origin !== 'https://checkout.novacpayment.com') throw Error();
      if (!complete) {
        location.assign(url.href);
        return;
      }
    } else if (checkoutSucceeded && !data?.transaction_reference) {
      error.textContent = 'No checkout link arrived. Retry with the same email to resume checkout.';
    } else if (data?.transaction_reference && !data.checkout_url) {
      error.textContent = 'Checkout is pending. Refresh the room before trying again.';
    } else {
      error.textContent = 'Novac couldn’t open checkout. Try again with the same email.';
    }
  } catch {
    error.textContent = 'Couldn’t connect to checkout. Check your connection and retry with the same email.';
  }
  resetCheckout();
};

if (roomId !== null) {
  byId('room').hidden = false;
  byId('ledger').append(byId('share'));
  setLink('?room=' + encodeURIComponent(roomId));
  if (roomId) loadRoom(returning ? 5 : 0);
  else byId('notice').textContent = 'Room not found. Ask the organiser for the full link.';
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      resetCheckout();
      loadRoom();
    }
  });
} else {
  byId('start').hidden = false;
}
