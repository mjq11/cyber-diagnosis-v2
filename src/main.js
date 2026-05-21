/**
 * 主入口 v2.0 — 页面状态管理 + 事件绑定 + 流程控制
 * 支持：昵称系统、双人合测/病友共振、海报皮肤切换、一键复制社交圈爆款文案
 */
import './style.css';
import { runDiagnosis, runDoubleDiagnosis } from './diagnosis.js';
import { LandingECG, drawReportECG } from './ecg.js';
import { initAudio, toggleSound, isSoundOn, playBeep, playScanSound, playDataTick, playStampSound, playSuccessChime } from './sound.js';
import { renderQRCode, generatePoster } from './poster.js';

// ============================================================
// DOM 引用
// ============================================================
const $ = (id) => document.getElementById(id);

const pages = {
  landing:  $('page-landing'),
  register: $('page-register'),
  input:    $('page-input'),
  symptoms: $('page-symptoms'),
  scanning: $('page-scanning'),
  report:   $('page-report'),
};

const els = {
  soundToggle:          $('sound-toggle'),
  soundIcon:            $('sound-icon'),
  btnStart:             $('btn-start'),
  userNickname:         $('user-nickname'),
  partnerWelcomeBanner: $('partner-welcome-banner'),
  partnerNameSpan:      $('partner-name-span'),
  btnToInput:           $('btn-to-input'),
  userInput:            $('user-input'),
  charCurrent:          $('char-current'),
  btnToSymptoms:        $('btn-to-symptoms'),
  btnDiagnose:          $('btn-diagnose'),
  scanText:             $('scan-text'),
  scanStatusText:       $('scan-status-text'),
  progressFill:         $('progress-fill'),
  scanPercent:          $('scan-percent'),
  reportId:             $('report-id'),
  reportDate:           $('report-date'),
  diagnosisName:        $('diagnosis-name'),
  diagnosisDesc:        $('diagnosis-desc'),
  ecgReport:            $('ecg-report'),
  prescriptionText:     $('prescription-text'),
  dangerFill:           $('danger-fill'),
  dangerValue:          $('danger-value'),
  stamp:                $('stamp'),
  stampText:            $('stamp-text'),
  stampPartner:         $('stamp-partner'),
  stampPartnerText:     $('stamp-partner-text'),
  qrCode:               $('qr-code'),
  btnSave:              $('btn-save'),
  btnCopyText:          $('btn-copy-text'),
  btnInvitePartner:     $('btn-invite-partner'),
  btnRetry:             $('btn-retry'),
  shareModal:           $('share-modal'),
  posterImage:          $('poster-image'),
  btnCloseModal:        $('btn-close-modal'),
  reportCard:           $('report-card'),
  moodSlider:           $('mood-slider'),
  symptomGrid:          $('symptom-grid'),
};

// ============================================================
// 状态与配置
// ============================================================
let landingECG = null;
let currentDiagnosis = null;
let userDiagnosisResult = null; // 当前用户个人的诊断数据备份
let beepInterval = null;
let selectedIdentity = null;
const selectedSymptoms = new Set();

let isUnionMode = false;      // 是否为双人模式
let partnerState = null;      // 联名病友数据（发起人）

// 症状标签配置
const SYMPTOMS = [
  { id: 'read_anxiety',   label: '📱 已读不回焦虑' },
  { id: 'monday_fear',    label: '😱 周一恐惧症' },
  { id: 'meeting_drift',  label: '💤 开会走神' },
  { id: 'midnight_emo',   label: '🌙 深夜emo' },
  { id: 'takeout_dilemma',label: '🥡 外卖选择困难' },
  { id: 'circle_perform', label: '🎭 朋友圈表演' },
  { id: 'info_hoarding',  label: '📌 收藏不看' },
  { id: 'toilet_scroll',  label: '🚽 带薪如厕' },
  { id: 'fake_busy',      label: '⌨️ 假装很忙' },
  { id: 'social_tired',   label: '😩 社交疲惫' },
  { id: 'overtime_ptsd',  label: '⏰ 加班PTSD' },
  { id: 'shopping_urge',  label: '🛒 冲动消费' },
];

const IDENTITY_LABELS = {
  worker: '💼 打工人',
  student: '📚 学生党',
  freelance: '🎨 自由职业',
  parent: '👶 全职爸妈',
  retiree: '🏄 退休冲浪',
  unknown: '👻 身份不明'
};

function getIdentityLabel(id) {
  return IDENTITY_LABELS[id] || '👻 赛博游魂';
}

// ============================================================
// 页面切换
// ============================================================
function navigateTo(page) {
  Object.values(pages).forEach(p => p.classList.remove('active'));
  pages[page].classList.add('active');
  window.scrollTo(0, 0);
}

// ============================================================
// 初始化与模式校验
// ============================================================
function initLanding() {
  const canvas = $('ecg-landing');
  landingECG = new LandingECG(canvas);
  landingECG.onBeep = () => playBeep();
  landingECG.start();
  beepInterval = setInterval(() => playBeep(), 1200);
}

function initSymptomGrid() {
  SYMPTOMS.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'symptom-tag';
    btn.textContent = s.label;
    btn.addEventListener('click', () => {
      initAudio();
      btn.classList.toggle('selected');
      if (selectedSymptoms.has(s.id)) selectedSymptoms.delete(s.id);
      else selectedSymptoms.add(s.id);
      playDataTick();
    });
    els.symptomGrid.appendChild(btn);
  });
}

function validateRegisterForm() {
  const nickname = els.userNickname.value.trim();
  els.btnToInput.disabled = !(nickname && selectedIdentity);
}

// ============================================================
// 病友合测链接加解密 (Base64 unicode 安全版)
// ============================================================
function decodePartnerData(str) {
  try {
    const jsonStr = decodeURIComponent(atob(str).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonStr);
  } catch (e) {
    console.warn('解码病友数据失败:', e);
    return null;
  }
}

function encodePartnerData(obj) {
  try {
    const jsonStr = JSON.stringify(obj);
    return btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, function(match, p1) {
      return String.fromCharCode(parseInt(p1, 16));
    }));
  } catch (e) {
    return '';
  }
}

function checkPartnerUrl() {
  const params = new URLSearchParams(window.location.search);
  const partnerB64 = params.get('partner');
  if (partnerB64) {
    const decoded = decodePartnerData(partnerB64);
    if (decoded && decoded.name && decoded.diagId) {
      partnerState = decoded;
      isUnionMode = true;
      els.partnerWelcomeBanner.classList.remove('hidden');
      els.partnerNameSpan.textContent = decoded.name;
    }
  }
}

// ============================================================
// 事件绑定
// ============================================================

// 音效开关
els.soundToggle.addEventListener('click', () => {
  initAudio();
  const on = toggleSound();
  els.soundIcon.textContent = on ? '🔊' : '🔇';
});

// 落地页 → 患者登记
els.btnStart.addEventListener('click', () => {
  initAudio();
  if (landingECG) { landingECG.stop(); landingECG = null; }
  if (beepInterval) { clearInterval(beepInterval); beepInterval = null; }
  navigateTo('register');
  
  // 聚焦昵称输入
  setTimeout(() => els.userNickname.focus(), 300);
});

// 监听昵称输入变化
els.userNickname.addEventListener('input', () => {
  validateRegisterForm();
});

// 身份选择
document.querySelectorAll('.id-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    initAudio();
    document.querySelectorAll('.id-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedIdentity = btn.dataset.id;
    validateRegisterForm();
    playDataTick();
  });
});

// 患者登记 → 输入页
els.btnToInput.addEventListener('click', () => {
  navigateTo('input');
  setTimeout(() => els.userInput.focus(), 300);
});

// 输入框字数统计 + 按钮启用
els.userInput.addEventListener('input', () => {
  const len = els.userInput.value.length;
  els.charCurrent.textContent = len;
  els.btnToSymptoms.disabled = len === 0;
});

// 输入页 → 症状速查
els.btnToSymptoms.addEventListener('click', () => {
  navigateTo('symptoms');
});

// "开始听诊" 按钮
els.btnDiagnose.addEventListener('click', () => {
  const text = els.userInput.value.trim();
  const nickname = els.userNickname.value.trim();

  // 将选中的症状关键字也加入匹配
  const symptomKeywords = [];
  if (selectedSymptoms.has('read_anxiety')) symptomKeywords.push('已读 不回 消息 焦虑');
  if (selectedSymptoms.has('monday_fear')) symptomKeywords.push('周一 上班 迟到 地铁 早起');
  if (selectedSymptoms.has('meeting_drift')) symptomKeywords.push('开会 走神 摸鱼 alt+tab');
  if (selectedSymptoms.has('midnight_emo')) symptomKeywords.push('失眠 半夜 emo 为什么');
  if (selectedSymptoms.has('takeout_dilemma')) symptomKeywords.push('外卖 吃什么 饿了 美团');
  if (selectedSymptoms.has('circle_perform')) symptomKeywords.push('朋友圈 分享 刷 推荐');
  if (selectedSymptoms.has('info_hoarding')) symptomKeywords.push('收藏 先存着 mark 干货 转发');
  if (selectedSymptoms.has('toilet_scroll')) symptomKeywords.push('摸鱼 厕所 带薪 划水');
  if (selectedSymptoms.has('fake_busy')) symptomKeywords.push('假装 装忙 划水 Alt+tab');
  if (selectedSymptoms.has('social_tired')) symptomKeywords.push('改天 下次 在忙 先这样 社交疲惫');
  if (selectedSymptoms.has('overtime_ptsd')) symptomKeywords.push('加班 deadline ddl 会议 需求');
  if (selectedSymptoms.has('shopping_urge')) symptomKeywords.push('买 下单 种草 凑单 购物车');

  const fullText = text + ' ' + symptomKeywords.join(' ');

  // 1. 运行个人诊断
  const userDiag = runDiagnosis(fullText);

  // 根据精神状态自评调整危险指数
  const moodVal = parseInt(els.moodSlider.value);
  userDiag.danger = Math.min(100, Math.max(5, userDiag.danger + (moodVal - 3) * 8));
  userDiagnosisResult = userDiag;

  // 2. 双人模式或单人模式分流
  if (isUnionMode && partnerState) {
    currentDiagnosis = runDoubleDiagnosis(partnerState, {
      name: nickname,
      identity: selectedIdentity,
      diagId: userDiag.id,
      danger: userDiag.danger,
      stamp: userDiag.stamp
    });
  } else {
    currentDiagnosis = {
      ...userDiag,
      nickname: nickname
    };
  }

  // 切到扫描页
  navigateTo('scanning');
  runScanAnimation(text);
});

// "保存诊断报告"
els.btnSave.addEventListener('click', async () => {
  els.btnSave.disabled = true;
  els.btnSave.textContent = '⏳ 生成中…';
  try {
    const dataUrl = await generatePoster(els.reportCard);
    els.posterImage.src = dataUrl;
    els.shareModal.classList.remove('hidden');
    playSuccessChime();
  } catch (e) {
    alert('海报生成失败，请重试');
  } finally {
    els.btnSave.disabled = false;
    els.btnSave.textContent = '📸 保存诊断报告';
  }
});

// 生成病友专属合测链接
function generateShareUrl() {
  if (!userDiagnosisResult) return window.location.href.split('?')[0];
  const partnerInfo = {
    name: els.userNickname.value.trim(),
    identity: selectedIdentity,
    diagId: userDiagnosisResult.id,
    danger: userDiagnosisResult.danger,
    stamp: userDiagnosisResult.stamp
  };
  return `${window.location.origin}${window.location.pathname}?partner=${encodePartnerData(partnerInfo)}`;
}

// 按钮：复制合测链接（仅单人可见）
els.btnInvitePartner.addEventListener('click', () => {
  initAudio();
  const shareUrl = generateShareUrl();
  copyToClipboard(shareUrl, '🤝 专属合测链接已复制！快发给死党，看看你们的疯批共振度！');
});

// 按钮：一键复制社交圈爆款发疯文案
els.btnCopyText.addEventListener('click', () => {
  initAudio();
  let text = '';
  const originUrl = window.location.href.split('?')[0];
  
  if (isUnionMode && partnerState) {
    text = `天呐！我刚刚和病友【${partnerState.name}】在【赛博精神科】完成了病友共振诊断！🏥\n我们被确诊为：【${currentDiagnosis.name}】\n两人精神契合度高达【${currentDiagnosis.matchLabel}】！😂\n专属联名处方：${currentDiagnosis.prescription}\n快去邀请你的死党，测测你们的契合度吧！👉 ${originUrl}`;
  } else {
    text = `我刚在【赛博精神科】被确诊为：【${currentDiagnosis.name}】！😭\n我的精神危险指数高达 ${currentDiagnosis.danger}%...\n医生给我的专属处方建议是：${currentDiagnosis.prescription}\n笑不活了！扫码长按也可以和我合测联名报告，快来看看你们的精神状态！👉 ${originUrl}`;
  }
  
  copyToClipboard(text, '📋 爆款发疯宣发文案已复制！可以直接去朋友圈、小红书贴贴啦！');
});

// "再测一次" — 清理所有状态并恢复到单人初始状态
els.btnRetry.addEventListener('click', () => {
  // 重置 URL 参数，避免重新加载又处于合测中
  try {
    const freshUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
    window.history.replaceState({ path: freshUrl }, '', freshUrl);
  } catch (e) {}

  els.userInput.value = '';
  els.userNickname.value = '';
  els.charCurrent.textContent = '0';
  els.btnToSymptoms.disabled = true;
  
  // 清理印章
  els.stamp.classList.remove('show');
  els.stamp.classList.add('hidden');
  els.stampPartner.classList.remove('show');
  els.stampPartner.classList.add('hidden');
  
  selectedSymptoms.clear();
  document.querySelectorAll('.symptom-tag').forEach(b => b.classList.remove('selected'));
  document.querySelectorAll('.id-btn').forEach(b => b.classList.remove('selected'));
  selectedIdentity = null;
  els.btnToInput.disabled = true;
  els.moodSlider.value = 3;
  
  // 退出联合模式，还原状态
  isUnionMode = false;
  partnerState = null;
  userDiagnosisResult = null;
  els.partnerWelcomeBanner.classList.add('hidden');

  // 恢复皮肤为经典复古
  els.reportCard.className = 'report-card skin-classic';
  document.querySelectorAll('.skin-btn').forEach(b => {
    b.classList.remove('active');
    if (b.dataset.skin === 'classic') b.classList.add('active');
  });

  navigateTo('register');
});

// 关闭分享弹窗
els.btnCloseModal.addEventListener('click', () => {
  els.shareModal.classList.add('hidden');
});
els.shareModal.querySelector('.modal-backdrop').addEventListener('click', () => {
  els.shareModal.classList.add('hidden');
});

// ============================================================
// 扫描动画
// ============================================================
const SCAN_MESSAGES = [
  '正在连接赛博精神科数据库…',
  '提取语义特征向量…',
  '分析情绪波动频率…',
  '比对精神状态指纹库…',
  '检测灵魂萎缩指数…',
  '评估多巴胺依赖程度…',
  '扫描社交疲劳因子…',
  '交叉验证症状谱系…',
  '生成精神诊断报告…',
];

function runScanAnimation(text) {
  els.scanText.textContent = text;
  els.progressFill.style.width = '0%';
  els.scanPercent.textContent = '0%';

  playScanSound();

  let progress = 0;
  let msgIdx = 0;
  const totalDuration = 2200;
  const tickInterval = 50;
  const totalTicks = totalDuration / tickInterval;
  let tick = 0;

  const timer = setInterval(() => {
    tick++;
    progress = Math.min(100, Math.round((tick / totalTicks) * 100));
    els.progressFill.style.width = progress + '%';
    els.scanPercent.textContent = progress + '%';

    if (tick % 8 === 0) {
      msgIdx = (msgIdx + 1) % SCAN_MESSAGES.length;
      els.scanStatusText.textContent = SCAN_MESSAGES[msgIdx];
      playDataTick();
    }

    if (progress >= 100) {
      clearInterval(timer);
      els.scanStatusText.textContent = '诊断完成 ✓';
      setTimeout(() => showReport(), 400);
    }
  }, tickInterval);
}

// ============================================================
// 显示诊断报告
// ============================================================
function showReport() {
  if (!currentDiagnosis) return;
  const d = currentDiagnosis;

  // 清除印章之前的强制展示状态
  els.stamp.classList.remove('show', 'hidden');
  els.stamp.classList.add('hidden');
  els.stampPartner.classList.remove('show', 'hidden');
  els.stampPartner.classList.add('hidden');

  // 获取单双人模式需要自适应显隐的 DOM
  const singles = document.querySelectorAll('.single-only');
  const unions = document.querySelectorAll('.union-only');

  if (isUnionMode && partnerState) {
    // 1. 双人模式渲染
    singles.forEach(el => el.classList.add('hidden'));
    unions.forEach(el => el.classList.remove('hidden'));

    // 设置双人专属行
    $('report-union-id').textContent = d.caseId;
    $('report-union-date').textContent = formatDate();
    $('union-p1-name').textContent = partnerState.name;
    $('union-p1-identity').textContent = getIdentityLabel(partnerState.identity);
    $('union-p2-name').textContent = els.userNickname.value.trim();
    $('union-p2-identity').textContent = getIdentityLabel(selectedIdentity);

    // 设置契合度与动画
    $('union-match-label').textContent = d.matchLabel;
    $('union-match-fill').style.width = '0%';
    setTimeout(() => {
      $('union-match-fill').style.width = d.matchRate + '%';
    }, 150);

    // 设置内容与指数
    els.diagnosisName.textContent = `【${d.name}】`;
    els.diagnosisDesc.textContent = d.desc;
    els.prescriptionText.textContent = d.prescription;
    $('danger-title-label').textContent = '精神共振危险指数';
    els.dangerValue.textContent = d.danger + '%';

    navigateTo('report');

    // 渐进伸展的指数条
    requestAnimationFrame(() => {
      els.dangerFill.style.width = d.danger + '%';
    });

    // 绘制心电图波形
    setTimeout(() => {
      drawReportECG(els.ecgReport, d.danger);
    }, 300);

    // 极富逼真感的落印动画 — 两个印章前后印上
    setTimeout(() => {
      els.stampText.textContent = partnerState.stamp;
      els.stamp.classList.remove('hidden');
      els.stamp.classList.add('show');
      playStampSound();
    }, 800);

    setTimeout(() => {
      els.stampPartnerText.textContent = d.stamp;
      els.stampPartner.classList.remove('hidden');
      els.stampPartner.classList.add('show');
      playStampSound();
    }, 1400);

    // 联名诊断二维码：合测完成了，二维码应该指向普通的首页，供别人重新开启独立测试
    const freshUrl = window.location.href.split('?')[0];
    renderQRCode(els.qrCode, freshUrl);
    $('qr-text-hint').textContent = '长按扫码诊断我的精神状态';

  } else {
    // 2. 单人模式渲染
    singles.forEach(el => el.classList.remove('hidden'));
    unions.forEach(el => el.classList.add('hidden'));

    $('report-name').textContent = d.nickname;
    els.reportId.textContent = d.caseId;
    els.reportDate.textContent = formatDate();

    els.diagnosisName.textContent = `【${d.name}】`;
    els.diagnosisDesc.textContent = d.desc;
    els.prescriptionText.textContent = d.prescription;
    $('danger-title-label').textContent = '精神危险指数';
    els.dangerValue.textContent = d.danger + '%';

    navigateTo('report');

    requestAnimationFrame(() => {
      els.dangerFill.style.width = d.danger + '%';
    });

    setTimeout(() => {
      drawReportECG(els.ecgReport, d.danger);
    }, 300);

    // 盖上单人发疯章
    setTimeout(() => {
      els.stampText.textContent = d.stamp;
      els.stamp.classList.remove('hidden');
      els.stamp.classList.add('show');
      playStampSound();
    }, 900);

    // 【终极裂变精髓】将二维码绘制为带有自己数据的“专属合测链接”！
    // 好友长按扫这张图的二维码，就能直接启动和他的“双人共振合测模式”！
    const partnerShareLink = generateShareUrl();
    renderQRCode(els.qrCode, partnerShareLink);
    $('qr-text-hint').textContent = '长按扫码与我精神共振';
  }

  saveHistory(d);
}

// ============================================================
// 皮肤切换管理器
// ============================================================
function initSkinSelector() {
  const skinBtns = document.querySelectorAll('.skin-btn');
  skinBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      initAudio();
      const skin = btn.dataset.skin;
      
      skinBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      els.reportCard.className = 'report-card';
      els.reportCard.classList.add(`skin-${skin}`);

      playDataTick();
    });
  });
}

// ============================================================
// 工具辅助
// ============================================================
function formatDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${h}:${min}`;
}

function saveHistory(diagnosis) {
  try {
    const history = JSON.parse(localStorage.getItem('cyber_diagnosis_history') || '[]');
    history.unshift({ ...diagnosis, date: formatDate() });
    if (history.length > 20) history.length = 20;
    localStorage.setItem('cyber_diagnosis_history', JSON.stringify(history));
  } catch (e) {}
}

function copyToClipboard(text, successMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg);
      playSuccessChime();
    }).catch(err => {
      fallbackCopyText(text, successMsg);
    });
  } else {
    fallbackCopyText(text, successMsg);
  }
}

function fallbackCopyText(text, successMsg) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.top = '0';
  textArea.style.left = '0';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand('copy');
    showToast(successMsg);
    playSuccessChime();
  } catch (err) {
    alert('复制失败，请手动选择复制。');
  }
  document.body.removeChild(textArea);
}

function showToast(msg) {
  const toast = document.createElement('div');
  toast.style.position = 'fixed';
  toast.style.top = '50%';
  toast.style.left = '50%';
  toast.style.transform = 'translate(-50%, -50%)';
  toast.style.background = 'rgba(10, 10, 20, 0.9)';
  toast.style.color = '#00ff88';
  toast.style.border = '1.5px solid rgba(0, 255, 136, 0.6)';
  toast.style.boxShadow = '0 0 25px rgba(0, 255, 136, 0.35)';
  toast.style.padding = '16px 24px';
  toast.style.borderRadius = '12px';
  toast.style.zIndex = '99999';
  toast.style.textAlign = 'center';
  toast.style.fontSize = '0.9rem';
  toast.style.fontWeight = 'bold';
  toast.style.maxWidth = '300px';
  toast.style.lineHeight = '1.6';
  toast.style.backdropFilter = 'blur(10px)';
  toast.style.animation = 'fadeIn 0.3s ease';
  toast.textContent = msg;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.transition = 'opacity 0.5s';
    toast.style.opacity = '0';
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 500);
  }, 2800);
}

// ============================================================
// 启动
// ============================================================
checkPartnerUrl();
initLanding();
initSymptomGrid();
initSkinSelector();
validateRegisterForm();
