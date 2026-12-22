<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>会员中心 · Kid Buddy</title>
  <link rel="stylesheet" href="./phone/membership.css">
</head>
<body>
  <main class="membership-page" aria-label="儿童会员中心">
    <h1 class="sr-only">会员中心</h1>
    <p class="sr-only" id="membership-state"></p>
    <div class="membership-scroll" id="membership-scroll">
      <div class="reference-body">
        <img class="membership-reference" src="./assets/membership-reference.webp" width="780" height="13328" decoding="async" alt="VIP儿童统一会员页面：会员套餐、内容权益、分龄听读、AI伴学、家长分享与常见问题" draggable="false">
        <button id="membership-back" class="back-hit" type="button" aria-label="返回上一页"></button>
        <div id="membership-plans" aria-label="选择会员套餐">
          <button class="plan-hit plan-annual" type="button" data-membership-plan="annual" aria-label="儿童VIP年卡，188元" aria-pressed="true"></button>
          <button class="plan-hit plan-monthly" type="button" data-membership-plan="monthly" aria-label="儿童VIP月卡，25元" aria-pressed="false"></button>
          <button class="plan-hit plan-quarterly" type="button" data-membership-plan="quarterly" aria-label="儿童VIP季卡，78元" aria-pressed="false"></button>
        </div>
        <button id="hero-checkout" class="hero-hit" type="button" aria-label="模拟确认协议并支付188元"><span class="hero-overlay" aria-hidden="true"><strong id="hero-price">¥188</strong><span id="hero-label">确认协议并支付</span></span></button>
      </div>
    </div>
    <footer class="membership-checkout" aria-label="会员购买">
      <strong id="checkout-price">¥188</strong>
      <span id="checkout-saving">累计已省170.0元</span>
      <button id="membership-pay" type="button" aria-label="模拟确认协议并支付188元"></button>
    </footer>
  </main>
  <script type="module" src="./phone/membership.js"></script>
</body>
</html>
