<?php
/**
 * create-checkout.php: turns a calculator estimate into a Stripe Checkout Session
 * for the kickoff deposit (40% of the estimate, which is the "40% KICKOFF" figure
 * the calculator shows) and returns the hosted Checkout URL.
 *
 * The browser sends only the selected service ids. Every price, the total and the
 * deposit are computed here from the catalog below, so nobody can change the amount.
 *
 * The secret key never lives in this repo. It is read from the STRIPE_CHECKOUT_KEY
 * environment variable or from api/config.php, which the deploy workflow writes
 * from the STRIPE_CHECKOUT_KEY GitHub secret (config.php is blocked by .htaccess).
 * Use a restricted key with only "Checkout Sessions: Write".
 *
 * KEEP THE CATALOG IN SYNC with ITEMS in src/components/ScopeEstimator.astro.
 */

const KR8_DEPOSIT_PERCENT = 40;
const KR8_SITE = 'https://kr8tiv.io';
const KR8_ALLOWED_ORIGINS = ['https://kr8tiv.io', 'https://www.kr8tiv.io'];
const KR8_RETURN_PATHS = ['/', '/services/'];

const KR8_CATALOG = [
    'landing' => ['label' => 'Landing page',        'floor' => 850,  'excl' => 'web'],
    'web'     => ['label' => 'Full website',        'floor' => 1950, 'excl' => 'landing'],
    'brand'   => ['label' => 'Branding + identity', 'floor' => 500,  'excl' => 'rebrand'],
    'rebrand' => ['label' => 'Full rebrand',        'floor' => 2450, 'excl' => 'brand'],
    'sign'    => ['label' => 'Signage concept',     'floor' => 500,  'excl' => ''],
    'pack'    => ['label' => 'Packaging + mockups', 'floor' => 800,  'excl' => ''],
    'ecom'    => ['label' => 'Ecommerce setup',     'floor' => 1500, 'excl' => ''],
    'video'   => ['label' => 'Promo video',         'floor' => 400,  'excl' => ''],
    'motion'  => ['label' => 'Motion + 3D',         'floor' => 750,  'excl' => ''],
    'ads'     => ['label' => 'Ads + acquisition',   'floor' => 900,  'excl' => ''],
    'app'     => ['label' => 'App product design',  'floor' => 3500, 'excl' => ''],
];

function kr8_reply(int $status, array $body): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body);
    exit;
}

function kr8_secret(): string {
    $key = getenv('STRIPE_CHECKOUT_KEY');
    if (is_string($key) && $key !== '') return trim($key);
    $file = __DIR__ . '/config.php';
    if (is_file($file)) {
        $cfg = include $file;
        if (is_array($cfg) && !empty($cfg['stripe_key'])) return trim((string) $cfg['stripe_key']);
    }
    return '';
}

/** Dollars to the display string used on the site, for example 1950 becomes $1,950. */
function kr8_money(int $n): string {
    return '$' . number_format($n, 0, '.', ',');
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    kr8_reply(200, ['ok' => true, 'configured' => kr8_secret() !== '', 'depositPercent' => KR8_DEPOSIT_PERCENT]);
}
if ($method !== 'POST') {
    kr8_reply(405, ['error' => 'Method not allowed.']);
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!in_array($origin, KR8_ALLOWED_ORIGINS, true) && getenv('KR8_ALLOW_ANY_ORIGIN') !== '1') {
    kr8_reply(403, ['error' => 'Request not allowed.']);
}

$input = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($input) || !isset($input['ids']) || !is_array($input['ids'])) {
    kr8_reply(400, ['error' => 'Choose at least one service.']);
}

$ids = [];
foreach ($input['ids'] as $id) {
    if (is_string($id) && isset(KR8_CATALOG[$id]) && !in_array($id, $ids, true)) $ids[] = $id;
}
if (count($ids) === 0) {
    kr8_reply(400, ['error' => 'Choose at least one service.']);
}
foreach ($ids as $id) {
    $excl = KR8_CATALOG[$id]['excl'];
    if ($excl !== '' && in_array($excl, $ids, true)) {
        kr8_reply(400, ['error' => 'Those services cannot be combined. Pick one of them.']);
    }
}

$total = 0;
$labels = [];
foreach ($ids as $id) {
    $total += KR8_CATALOG[$id]['floor'];
    $labels[] = KR8_CATALOG[$id]['label'];
}
$deposit = (int) round($total * KR8_DEPOSIT_PERCENT / 100);
if ($deposit < 1) kr8_reply(400, ['error' => 'Deposit could not be calculated.']);

$path = (isset($input['path']) && is_string($input['path']) && in_array($input['path'], KR8_RETURN_PATHS, true)) ? $input['path'] : '/';

$secret = kr8_secret();
if ($secret === '') {
    kr8_reply(503, ['error' => 'Card checkout is not set up yet.']);
}

$serviceList = implode(', ', $labels);
$summary = 'Services: ' . $serviceList . '. Estimate ' . kr8_money($total) . ' CAD. Deposit (' . KR8_DEPOSIT_PERCENT . '%) ' . kr8_money($deposit) . ' CAD.';
$meta = [
    'source' => 'kr8tiv.io calculator',
    'services' => implode(',', $ids),
    'service_names' => $serviceList,
    'estimate_total_cad' => (string) $total,
    'deposit_cad' => (string) $deposit,
    'deposit_percent' => (string) KR8_DEPOSIT_PERCENT,
];

$params = [
    'mode' => 'payment',
    'submit_type' => 'pay',
    'success_url' => KR8_SITE . '/start/?deposit=paid#s02',
    'cancel_url' => KR8_SITE . $path . '?deposit=cancelled#estimator',
    'billing_address_collection' => 'auto',
    'adaptive_pricing' => ['enabled' => 'false'],
    'payment_method_types' => ['card'],
    'consent_collection' => ['terms_of_service' => 'required'],
    'line_items' => [[
        'quantity' => 1,
        'price_data' => [
            'currency' => 'cad',
            'unit_amount' => $deposit * 100,
            'product_data' => [
                'name' => 'KR8TIV project deposit (' . KR8_DEPOSIT_PERCENT . '% kickoff)',
                'description' => $summary,
            ],
        ],
    ]],
    'metadata' => $meta,
    'payment_intent_data' => [
        'description' => 'KR8TIV deposit. ' . $summary,
        'metadata' => $meta,
    ],
    'custom_text' => [
        'submit' => ['message' => 'By paying you agree to [our terms](' . KR8_SITE . '/terms/).'],
        'after_submit' => ['message' => 'Thank you. We will email you soon to book your kickoff.'],
    ],
];

$base = getenv('STRIPE_API_BASE') ?: 'https://api.stripe.com';
$ch = curl_init($base . '/v1/checkout/sessions');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => http_build_query($params),
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $secret],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 20,
]);
$raw = curl_exec($ch);
$code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);

$session = is_string($raw) ? json_decode($raw, true) : null;
if ($code !== 200 || !is_array($session) || empty($session['url'])) {
    error_log('kr8 checkout failed: HTTP ' . $code . ' ' . (is_string($raw) ? substr($raw, 0, 300) : 'no response'));
    kr8_reply(502, ['error' => 'Card checkout is unavailable right now.']);
}

kr8_reply(200, ['url' => $session['url'], 'total' => $total, 'deposit' => $deposit]);
