import { analyzeInput } from '@phishshield/analyzer';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'phishshield-analyze',
    title: 'Analyze with PhishShield (local)',
    contexts: ['selection', 'link'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== 'phishshield-analyze') return;
  const text = info.selectionText || info.linkUrl || '';
  if (!text.trim()) return;

  const analysis = analyzeInput(text);
  await chrome.storage.local.set({
    lastReport: {
      analysis,
      learnerGuess: null,
      createdAt: new Date().toISOString(),
    },
  });

  await chrome.tabs.create({ url: chrome.runtime.getURL('report.html') });
});
