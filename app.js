const topicEl=document.getElementById('topic');
const statusText=document.getElementById('statusText');
const tasks={
 story:t=>`मेरे YouTube चैनल "जादुई कहानी संसार" के लिए विषय "${t}" पर 5–8 मिनट की पूरी मौलिक हिंदी कार्टून कहानी लिखो। बच्चों और पूरे परिवार के लिए सुरक्षित, रोचक शुरुआत, भावनात्मक मोड़, स्पष्ट अंत और सीख हो। महिला हिंदी वॉइसओवर के अनुकूल narration और scene headings दो।`,
 scenes:t=>`"${t}" कहानी के लिए 12–16 अलग-अलग cartoon scenes का shot list बनाओ। आरव (नीली जैकेट, पीला बैग), मीरा (गुलाबी फ्रॉक, दो चोटियाँ), चीकू (सफेद खरगोश) की visual consistency रखो। हर सीन के लिए image prompt, camera framing और action लिखो।`,
 edit:t=>`"${t}" के 5–8 मिनट के cartoon video के लिए mobile editor में लागू होने वाला editing plan बनाओ: scene durations, slow zoom/pan, transitions, subtitles, music और sound effects।`,
 voice:t=>`"${t}" की 5–8 मिनट की कहानी के लिए प्यारी, साफ़, बच्चों के अनुकूल महिला हिंदी आवाज़ में बोलने योग्य narration script तैयार करो। केवल बोले जाने वाले शब्द दो और pauses चिन्हित करो।`,
 thumbnail:t=>`"${t}" के लिए 16:9 YouTube thumbnail का detailed image prompt दो। चमकीले रंग, बड़े भाव, मुख्य किरदार, रहस्य और कम शब्दों वाला readable Hindi text हो।`,
 seo:t=>`"${t}" के लिए YouTube SEO pack बनाओ: 3 clickable Hindi titles, 2-paragraph description, relevant tags, hashtags, pinned comment और audience-friendly chapters. झूठे या misleading claims न हों।`
};
function openChat(message){window.open('https://chatgpt.com/?q='+encodeURIComponent(message),'_blank');}
document.getElementById('makePlan').addEventListener('click',()=>{const t=topicEl.value.trim();if(!t){alert('कहानी का विषय लिखें।');return;}openChat(tasks.story(t));statusText.textContent='कहानी की तैयारी ChatGPT में खोली गई है';});
document.querySelectorAll('[data-task]').forEach(btn=>btn.addEventListener('click',()=>{const t=topicEl.value.trim();if(!t){alert('पहले कहानी का विषय लिखें।');return;}openChat(tasks[btn.dataset.task](t));statusText.textContent=btn.textContent+' — ChatGPT में खोला गया';}));
