/**
 * 海报生成模块 — html2canvas 截图 + QR Code 二维码
 */
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';

/**
 * 在 Canvas 元素上绘制二维码
 * @param {HTMLCanvasElement} canvas 目标 canvas
 * @param {string} url 二维码内容
 */
export async function renderQRCode(canvas, url) {
  try {
    await QRCode.toCanvas(canvas, url, {
      width: 128,
      margin: 1,
      color: {
        dark: '#1a1a2e',
        light: '#ffffff', // 强制纯白背景，确保在任何皮肤卡片下二维码都能 100% 成功识别扫码
      },
    });
    // 缩放 canvas 显示尺寸
    canvas.style.width = '64px';
    canvas.style.height = '64px';
  } catch (err) {
    console.warn('二维码生成失败:', err);
  }
}

/**
 * 生成分享海报
 * @param {HTMLElement} reportEl 报告卡片 DOM 元素
 * @returns {Promise<string>} base64 图片数据
 */
export async function generatePoster(reportEl) {
  try {
    const canvas = await html2canvas(reportEl, {
      useCORS: true,
      scale: 2, // 高清截图
      backgroundColor: null, // 去除硬编码背景色，允许捕获多套皮肤背景
      width: reportEl.offsetWidth,
      windowWidth: reportEl.offsetWidth,
      // 忽略不需要截入海报的元素
      ignoreElements: (el) => el.classList?.contains('no-poster'),
    });

    return canvas.toDataURL('image/png', 0.95);
  } catch (err) {
    console.error('海报生成失败:', err);
    throw err;
  }
}
