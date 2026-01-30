/* ==================== CHATBOT LOGIC ==================== */

class HeyAstamika {
    constructor() {
        this.currentLanguage = 'en';
        this.chatData = null;
        this.doctors = [];
        this.conversationHistory = [];
        this.isOpen = false;
        this.isLoading = false;
        this.init();
    }

    async init() {
        // Load chatbot data
        await this.loadChatData();
        
        // Load doctors from database
        await this.loadDoctorsFromDatabase();
        
        // Create chatbot UI
        this.createChatbotUI();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Send initial greeting
        setTimeout(() => this.sendGreeting(), 500);
    }

    async loadChatData() {
        try {
            const response = await fetch('js/chatbot-data.json?v=' + Date.now());
            this.chatData = await response.json();
            console.log('Chatbot data loaded successfully');
        } catch (error) {
            console.error('Error loading chatbot data:', error);
            this.chatData = {
                greetings: { general: { en: ["Hello! I'm Hey_Astamika. How can I help?"], bn: ["হ্যালো! আমি Hey_Astamika। আমি কীভাবে সাহায্য করতে পারি?"] } },
                medical_conditions: {},
                common_medicines: {}
            };
        }
    }

    async loadDoctorsFromDatabase() {
        try {
            // Try to fetch doctors from the HMS admin API with cache busting
            const response = await fetch('../backend/get-doctors.php?v=' + Date.now());
            const data = await response.json();
            
            if (data.success && Array.isArray(data.doctors)) {
                this.doctors = data.doctors;
                console.log('Doctors loaded from database:', this.doctors.length);
            } else {
                console.warn('No doctors found from database, using fallback');
                this.doctors = [];
            }
        } catch (error) {
            console.error('Error loading doctors from database:', error);
            this.doctors = [];
        }
    }

    createChatbotUI() {
        // Create toggle button
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'chatbot-toggle-btn';
        toggleBtn.innerHTML = '<i class="fas fa-comment-dots"></i>';
        toggleBtn.onclick = () => this.toggleChatbot();
        document.body.appendChild(toggleBtn);

        // Create chatbot widget
        const widget = document.createElement('div');
        widget.className = 'chatbot-widget';
        widget.id = 'chatbot-widget';
        widget.innerHTML = `
            <div class="chatbot-header">
                <div class="chatbot-header-title">
                    <div class="chatbot-header-icon">
                        <i class="fas fa-stethoscope"></i>
                    </div>
                    <h3>Hey_Astamika</h3>
                </div>
                <button class="chatbot-close-btn" onclick="document.querySelector('.chatbot-widget').classList.remove('active'); document.querySelector('.chatbot-toggle-btn').classList.remove('hide');">
                    <i class="fas fa-times"></i>
                </button>
            </div>

            <div class="chatbot-messages" id="chatbot-messages"></div>

            <div class="chatbot-sample-messages" style="padding: 8px 12px 0 12px; font-size: 0.95em; color: #888;">
                <b>Try these:</b>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='heart pain'">heart pain</span>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='emergency number'">emergency number</span>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='psychiatrist doctor appointment'">psychiatrist doctor appointment</span>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='pet bethar medicine'">pet bethar medicine</span>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='matha bethar medicine'">matha bethar medicine</span>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='fever medicine'">fever medicine</span>
                <span class="chatbot-sample" style="cursor:pointer; color:#4a90e2; margin-right:8px;" onclick="document.getElementById('chatbot-input').value='cold medicine'">cold medicine</span>
            </div>

            <div class="chatbot-input-area">
                <input 
                    type="text" 
                    class="chatbot-input" 
                    id="chatbot-input" 
                    placeholder="Type your message..."
                    autocomplete="off"
                />
                <button class="chatbot-send-btn" id="chatbot-send-btn">
                    <i class="fas fa-paper-plane"></i>
                </button>
            </div>
        `;
        document.body.appendChild(widget);

        this.messagesContainer = document.getElementById('chatbot-messages');
        this.inputField = document.getElementById('chatbot-input');
        this.sendButton = document.getElementById('chatbot-send-btn');
    }

    setupEventListeners() {
        this.sendButton.addEventListener('click', () => this.handleUserMessage());
        this.inputField.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleUserMessage();
        });
    }

    toggleChatbot() {
        const widget = document.querySelector('.chatbot-widget');
        const toggleBtn = document.querySelector('.chatbot-toggle-btn');
        
        if (!this.isOpen) {
            widget.classList.add('active');
            toggleBtn.classList.add('hide');
            this.inputField.focus();
            this.isOpen = true;
        } else {
            widget.classList.remove('active');
            toggleBtn.classList.remove('hide');
            this.isOpen = false;
        }
    }

    sendGreeting() {
        const greetings = this.chatData.greetings;
        const timeOfDay = this.getTimeOfDay();
        let greeting = '';

        if (greetings.time_based && greetings.time_based[timeOfDay]) {
            const timeGreetings = greetings.time_based[timeOfDay][this.currentLanguage];
            greeting = timeGreetings[Math.floor(Math.random() * timeGreetings.length)];
        } else {
            const generalGreetings = greetings.general[this.currentLanguage];
            greeting = generalGreetings[Math.floor(Math.random() * generalGreetings.length)];
        }

        this.addBotMessage(greeting);
    }

    getTimeOfDay() {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'morning';
        if (hour >= 12 && hour < 17) return 'afternoon';
        if (hour >= 17 && hour < 21) return 'evening';
        return 'night'; // 21:00 - 04:59
    }

    handleUserMessage() {
        const message = this.inputField.value.trim();
        if (!message || this.isLoading) return;

        // Add user message to UI
        this.addUserMessage(message);
        this.inputField.value = '';

        // Hide sample suggestions after first user message
        const sampleMsgDiv = document.querySelector('.chatbot-sample-messages');
        if (sampleMsgDiv) sampleMsgDiv.style.display = 'none';

        // Add to conversation history
        this.conversationHistory.push({ role: 'user', message });

        // Show typing indicator
        this.showTypingIndicator();
        this.isLoading = true;

        // Process message and respond
        setTimeout(() => this.processMessage(message), 500);
    }

    processMessage(message) {
        const lowerMessage = message.toLowerCase();
        let response = '';
        let hasResponse = false;

        // Check for language switch
        if (lowerMessage.includes('bangla') || lowerMessage.includes('বাংলা') || lowerMessage === 'bn') {
            this.currentLanguage = 'bn';
            response = 'আমি এখন বাংলায় কথা বলব। 🇧🇩';
            hasResponse = true;
        } else if (lowerMessage.includes('english') || lowerMessage.includes('ইংরেজি') || lowerMessage === 'en') {
            this.currentLanguage = 'en';
            response = 'I will now speak in English. 🇬🇧';
            hasResponse = true;
        }

        // Check for doctor inquiry FIRST (before medical conditions) to avoid keyword conflicts like "doctor ache"
        // Priority: Check specialty-specific doctors first, then fall back to all_doctors
        if (!hasResponse && this.chatData.doctor_inquiry) {
            let allDoctorsData = null;
            
            // First pass: Check specialty-specific doctor inquiries (exclude all_doctors)
            for (const [doctorType, data] of Object.entries(this.chatData.doctor_inquiry)) {
                if (doctorType === 'all_doctors') {
                    allDoctorsData = data; // Save for later
                    continue;
                }
                if (data.keywords.some(keyword => this.matchKeyword(lowerMessage, keyword))) {
                    response = this.handleDoctorInquiry(doctorType, data);
                    hasResponse = true;
                    console.log('Matched specialty doctor:', doctorType);
                    break;
                }
            }
            
            // Second pass: If no specialty matched, check general all_doctors
            if (!hasResponse && allDoctorsData) {
                if (allDoctorsData.keywords.some(keyword => this.matchKeyword(lowerMessage, keyword))) {
                    response = this.handleDoctorInquiry('all_doctors', allDoctorsData);
                    hasResponse = true;
                    console.log('Matched all doctors');
                }
            }
        }

        // Check if user is asking for medicine for a condition (e.g., "medicine for headache")
        if (!hasResponse && (lowerMessage.includes('medicine') || lowerMessage.includes('ওষুধ') || lowerMessage.includes('drug') || lowerMessage.includes('tablet'))) {
            for (const [condition, data] of Object.entries(this.chatData.medical_conditions)) {
                if (data.keywords.some(keyword => this.matchKeyword(lowerMessage, keyword))) {
                    response = this.handleMedicalConditionWithMedicine(condition, data);
                    hasResponse = true;
                    break;
                }
            }
        }

        // Check for medical conditions
        if (!hasResponse) {
            for (const [condition, data] of Object.entries(this.chatData.medical_conditions)) {
                if (data.keywords.some(keyword => this.matchKeyword(lowerMessage, keyword))) {
                    response = this.handleMedicalCondition(condition, data);
                    hasResponse = true;
                    break;
                }
            }
        }

        // Check for medicine inquiry
        if (!hasResponse) {
            for (const [medicine, data] of Object.entries(this.chatData.common_medicines)) {
                if (data.names.some(name => this.matchKeyword(lowerMessage, name))) {
                    response = this.handleMedicineInquiry(medicine, data);
                    hasResponse = true;
                    break;
                }
            }
        }

        // Check for FAQ
        if (!hasResponse) {
            for (const [key, faqItem] of Object.entries(this.chatData.faq)) {
                const question = faqItem.question[this.currentLanguage].toLowerCase();
                if (lowerMessage.includes(question) || question.includes(lowerMessage)) {
                    response = faqItem.answer[this.currentLanguage];
                    hasResponse = true;
                    break;
                }
            }
        }

        // Default responses
        if (!hasResponse) {
            const keywords = message.split(' ');
            
            if (keywords.some(k => this.chatData.keywords.greeting_keywords.includes(k.toLowerCase()))) {
                response = this.getRandomGreeting();
                hasResponse = true;
            } else if (keywords.some(k => this.chatData.keywords.gratitude_keywords && this.chatData.keywords.gratitude_keywords.includes(k.toLowerCase()))) {
                response = this.getRandomThankYouReply();
                hasResponse = true;
            } else if (keywords.some(k => this.chatData.keywords.help_keywords.includes(k.toLowerCase()))) {
                response = this.currentLanguage === 'en' 
                    ? 'I can help you with:\n• Booking doctor appointments\n• Medicine information\n• Health tips\n• Emergency contacts\n\nWhat would you like help with?'
                    : 'আমি আপনাকে সাহায্য করতে পারি:\n• ডাক্তার অ্যাপয়েন্টমেন্ট বুকিং\n• ওষুধের তথ্য\n• স্বাস্থ্য টিপস\n• জরুরী যোগাযোগ\n\nআপনি কী সাহায্য চান?';
                hasResponse = true;
            } else if (keywords.some(k => this.chatData.keywords.emergency_keywords.includes(k.toLowerCase()))) {
                response = this.chatData.responses.emergency[this.currentLanguage];
                hasResponse = true;
            }
        }

        // If still no response
        if (!hasResponse) {
            response = this.chatData.chatbot_personality.default_responses.unclear_query[this.currentLanguage];
        }

        this.removeTypingIndicator();
        this.addBotMessage(response);
        this.conversationHistory.push({ role: 'bot', message: response });
        this.isLoading = false;
    }

    handleMedicalCondition(condition, data) {
        let fullResponse = '';

        // Add urgent warning at the beginning if applicable
        if (data.urgent) {
            fullResponse = `⚠️ ${this.chatData.responses.emergency[this.currentLanguage]}\n\n`;
        }

        // Always add the base response
        const response = data.response[this.currentLanguage];
        fullResponse += response + '\n\n';

        // For stomach problems, suggest medicines
        if (condition === 'stomach_problems') {
            fullResponse += this.currentLanguage === 'en' 
                ? '💊 Suggested Medicines:\n' 
                : '💊 সুপারিশকৃত ওষুধ:\n';
            
            // Show suggested medicines for stomach
            const suggestedMedicines = ['omeprazole', 'paracetamol'];
            suggestedMedicines.forEach(med => {
                if (this.chatData.common_medicines[med]) {
                    fullResponse += this.formatMedicineCard(this.chatData.common_medicines[med]);
                }
            });
            
            fullResponse += '\n' + (this.currentLanguage === 'en'
                ? '<a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">🔗 Find more medicines on MediMap</a>\n\n'
                : '<a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">🔗 MediMap এ আরও ওষুধ খুঁজুন</a>\n\n');
        }

        // Filter doctors from database based on specialization
        const specialists = this.filterDoctorsBySpecialty(data.specialist);
        
        if (specialists && specialists.length > 0) {
            fullResponse += this.currentLanguage === 'en' ? '👨‍⚕️ Recommended Doctors:\n' : '👨‍⚕️ সুপারিশকৃত ডাক্তাররা:\n';
            
            specialists.forEach((doctor, index) => {
                if (index < 2) { // Show top 2 doctors
                    fullResponse += this.formatDoctorCard(doctor);
                }
            });

            fullResponse += '\n' + (this.currentLanguage === 'en' 
                ? '📅 Would you like to book an appointment?' 
                : '📅 আপনি কি অ্যাপয়েন্টমেন্ট বুক করতে চান?');
        } else {
            fullResponse += this.currentLanguage === 'en'
                ? 'No doctors available for this specialty currently.'
                : 'এই বিশেষত্বের জন্য বর্তমানে কোনো ডাক্তার উপলব্ধ নয়।';
        }

        return fullResponse;
    }

    handleMedicalConditionWithMedicine(condition, data) {
        // When user asks for medicine for a condition
        let fullResponse = '';

        // Show medicines first, then doctors
        const medicineMap = {
            'stomach_problems': ['omeprazole', 'paracetamol', 'antacid'],
            'fever': ['paracetamol', 'aspirin'],
            'headache': ['paracetamol', 'aspirin'],
            'pain': ['paracetamol', 'aspirin'],
            'cold': ['antihistamine'],
            'skin_problems': ['antihistamine'],
            'womens_health': ['paracetamol']
        };

        fullResponse += this.currentLanguage === 'en' 
            ? '💊 Suggested Medicines:\n\n'
            : '💊 সুপারিশকৃত ওষুধ:\n\n';

        const medicines = medicineMap[condition] || [];
        if (medicines.length > 0) {
            medicines.forEach(med => {
                if (this.chatData.common_medicines[med]) {
                    fullResponse += this.formatMedicineCard(this.chatData.common_medicines[med]);
                }
            });
        }

        fullResponse += '\n' + (this.currentLanguage === 'en'
            ? '<a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">🔗 Find more medicines on MediMap</a>\n\n'
            : '<a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">🔗 MediMap এ আরও ওষুধ খুঁজুন</a>\n\n');

        // Then show doctors
        fullResponse += this.currentLanguage === 'en'
            ? 'Or consult a doctor for proper diagnosis:\n\n'
            : 'অথবা সঠিক রোগ নির্ণয়ের জন্য একজন ডাক্তারের সাথে পরামর্শ করুন:\n\n';

        const specialists = this.filterDoctorsBySpecialty(data.specialist);
        if (specialists && specialists.length > 0) {
            specialists.forEach((doctor, index) => {
                if (index < 1) { // Show top 1 doctor
                    fullResponse += this.formatDoctorCard(doctor);
                }
            });
        }

        return fullResponse;
    }

    filterDoctorsBySpecialty(specialty) {
        if (!this.doctors || this.doctors.length === 0) {
            return [];
        }

        // Normalize specialty matching
        const normalizeSpecialty = (s) => s.toLowerCase().replace(/\s+/g, '');
        const targetSpecialty = normalizeSpecialty(specialty);

        return this.doctors.filter(doctor => {
            const docSpecialty = normalizeSpecialty(doctor.specialization || '');
            // Exact or partial match
            if (docSpecialty === targetSpecialty || 
                docSpecialty.includes(targetSpecialty) || 
                targetSpecialty.includes(docSpecialty)) {
                return true;
            }
            // Fuzzy match for typos (Levenshtein-like)
            if (this.fuzzyMatch(targetSpecialty, docSpecialty)) {
                return true;
            }
            // Special case matching for common variations
            if (targetSpecialty === 'generalphysician' && (docSpecialty.includes('general') || docSpecialty.includes('physician'))) {
                return true;
            }
            return false;
        }).sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    // Fuzzy keyword matching - handles typos and misspellings
    matchKeyword(message, keyword) {
        const msg = message.toLowerCase();
        const kw = keyword.toLowerCase();

        // Only match if keyword is a full word or exact substring (not fuzzy for medical conditions)
        // Use word boundaries for strictness
        const wordBoundaryRegex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\b`, 'i');
        if (wordBoundaryRegex.test(msg)) return true;

        // Also match plural forms (keyword + 's')
        const pluralRegex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}s\\b`, 'i');
        if (pluralRegex.test(msg)) return true;

        // For very short keywords (<=3 chars), require exact match
        if (kw.length <= 3) return false;

        // Fuzzy match for typos in keywords (Levenshtein distance <= 2)
        if (kw.length > 3) {
            const words = msg.split(/\s+/);
            for (let word of words) {
                if (this.fuzzyMatch(kw, word)) {
                    return true;
                }
            }
        }

        return false;
    }

    // Fuzzy matching for typos - returns true if strings are similar enough
    fuzzyMatch(str1, str2) {
        const maxLen = Math.max(str1.length, str2.length);
        if (maxLen === 0) return true;
        
        // Allow up to 30% difference in length for typos
        const minLen = Math.min(str1.length, str2.length);
        if (minLen < maxLen * 0.7) return false;
        
        // Count matching characters in sequence
        let matches = 0;
        for (let i = 0; i < Math.min(str1.length, str2.length); i++) {
            if (str1[i] === str2[i]) matches++;
        }
        
        // If more than 60% of characters match, consider it a fuzzy match
        return matches / maxLen > 0.6;
    }

    handleMedicineInquiry(medicineKey, medicineData) {
        let response = '';

        if (!medicineData.available) {
            response = this.currentLanguage === 'en'
                ? `This medicine is not currently available. Please search on <a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">MediMap</a> to find it nearby you.\n\n💊 <strong>Alternative Medicines:</strong>`
                : `এই ওষুধটি বর্তমানে উপলব্ধ নয়। কাছাকাছি খুঁজে পেতে <a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">MediMap</a> এ যান।\n\n💊 <strong>বিকল্প ওষুধ:</strong>`;
            
            // Show alternative medicines (common substitutes)
            const alternatives = this.getAlternativeMedicines(medicineKey);
            if (alternatives.length > 0) {
                alternatives.forEach(altMed => {
                    if (this.chatData.common_medicines[altMed]) {
                        response += '\n' + this.formatMedicineCard(this.chatData.common_medicines[altMed]);
                    }
                });
            }
            
            response += '\n\n' + (this.currentLanguage === 'en'
                ? '🔗 <a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">Find on MediMap</a>'
                : '🔗 <a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">MediMap এ খুঁজুন</a>');
        } else {
            response = this.formatMedicineCard(medicineData);
            response += '\n\n' + (this.currentLanguage === 'en'
                ? '🔗 <a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">Buy on MediMap</a>'
                : '🔗 <a href="https://medimap247.github.io/MediMap/index.html" target="_blank" class="chat-link">MediMap এ কিনুন</a>');
        }

        return response;
    }

    getAlternativeMedicines(medicineKey) {
        // Map of medicines to their alternatives
        const alternatives = {
            'paracetamol': ['aspirin'],
            'omeprazole': ['ranitidine'],
            'aspirin': ['paracetamol'],
            'ranitidine': ['omeprazole']
        };
        return alternatives[medicineKey] || [];
    }

    handleDoctorInquiry(doctorType, data) {
        const response = data.response[this.currentLanguage];
        let fullResponse = response + '\n\n';

        let doctorsToShow = [];
        let isSpecialtySearch = false;
        
        if (!data.specialty || data.specialty.trim() === "") {
            // Show all doctors from the database
            doctorsToShow = this.doctors;
            isSpecialtySearch = false;
        } else {
            // Filter by specialty
            doctorsToShow = this.filterDoctorsBySpecialty(data.specialty);
            isSpecialtySearch = true;
        }

        if (doctorsToShow && doctorsToShow.length > 0) {
            fullResponse += `<div class="doctors-list">`;
            doctorsToShow.forEach(doctor => {
                fullResponse += this.formatDoctorCard(doctor);
            });
            fullResponse += `</div>`;
        } else {
            // No doctors found for this specialty
            fullResponse += this.currentLanguage === 'en'
                ? `No ${data.specialty} doctors are currently available.\n\n<button onclick="document.getElementById('chatbot-input').value='doctor'; document.querySelector('.chatbot-send-btn').click();" style="padding:8px 12px; background:#667eea; color:white; border:none; border-radius:6px; cursor:pointer; font-size:0.9em;">Show all doctors</button>`
                : `বর্তমানে কোন ${data.specialty} ডাক্তার উপলব্ধ নেই।\n\n<button onclick="document.getElementById('chatbot-input').value='doctor'; document.querySelector('.chatbot-send-btn').click();" style="padding:8px 12px; background:#667eea; color:white; border:none; border-radius:6px; cursor:pointer; font-size:0.9em;">সব ডাক্তার দেখান</button>`;
        }

        return fullResponse;
    }

    formatDoctorCard(doctor) {
        let card = `<div class="doctor-card" style="margin: 10px 0; padding: 10px 14px 2px 14px; border-radius: 12px; background: #232b36; box-shadow: 0 2px 8px rgba(15,118,110,0.08); color: #e6f1f7; max-width: 100%; box-sizing: border-box; overflow-wrap: break-word; min-height: unset; height: auto;">
            <div class="doctor-name" style="font-size: 1.13rem; font-weight: 600; color: #3fe0c5; margin-bottom: 2px; letter-spacing: 0.01em; word-wrap: break-word; word-break: break-all; overflow-wrap: break-word; display: block;">👨‍⚕️ ${doctor.name || 'Dr. Unknown'}</div>
            <div class="doctor-info" style="margin-bottom: 2px; color: #e6f1f7; font-size: 1em; word-wrap: break-word; word-break: break-all; overflow-wrap: break-word; display: block;">${doctor.specialization || 'Specialist'}</div>
            ${doctor.hospital ? `<div class="doctor-info" style="margin-bottom: 2px; color: #b2c2d6; font-size: 0.97em; word-wrap: break-word; word-break: break-all; overflow-wrap: break-word; display: block;">🏥 ${doctor.hospital}</div>` : ''}
            <div style="display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 4px 0 0 0;">
                ${doctor.experience ? `<div class="doctor-info" style="color: #b2c2d6; font-size: 0.97em; white-space: normal;">${doctor.experience} experience</div>` : ''}
                ${doctor.rating ? `<div class="doctor-info" style="color: #ffe066; font-size: 0.97em;">🌟 ${doctor.rating}</div>` : ''}
                ${doctor.consultation_fee ? `<div class="doctor-info" style="color: #3fe0c5; font-size: 0.97em; white-space: normal;">💵 ${doctor.consultation_fee}</div>` : ''}
            </div>
            ${doctor.available_days && doctor.available_time ? `<div class="doctor-info" style="margin-top: 4px; color: #e6f1f7; font-size: 0.97em; word-wrap: break-word; word-break: break-all; overflow-wrap: break-word; display: block;">🗓️ ${doctor.available_days.join(', ')} | ⏰ ${doctor.available_time}</div>` : ''}
        </div>`;
        return card.trim();
    }

    formatMedicineCard(medicineData) {
        const usesStr = medicineData.uses[this.currentLanguage].join(', ');
        const precautions = medicineData.precautions[this.currentLanguage];
        
        return `<div class="medicine-card">
            <div class="medicine-name">💊 ${medicineData.names[0]}</div>
            <div class="medicine-info">📋 Generic: ${medicineData.generic}</div>
            <div class="medicine-info">🏷️ Uses: ${usesStr}</div>
            <div class="medicine-info">💉 Dosage: ${medicineData.dosage}</div>
            <div class="medicine-info">⏰ Frequency: ${medicineData.frequency}</div>
            <div class="precaution">⚠️ ${precautions}</div>
        </div>`;
    }

    getRandomGreeting() {
        const greetings = this.chatData.greetings.general[this.currentLanguage];
        return greetings[Math.floor(Math.random() * greetings.length)];
    }

    getRandomThankYouReply() {
        if (this.chatData.keywords.gratitude_replies && this.chatData.keywords.gratitude_replies[this.currentLanguage]) {
            const replies = this.chatData.keywords.gratitude_replies[this.currentLanguage];
            return replies[Math.floor(Math.random() * replies.length)];
        }
        return this.currentLanguage === 'en' ? 'You\'re welcome! 😊' : 'আপনাকে স্বাগতম! 😊';
    }

    addUserMessage(message) {
        this.removeTypingIndicator();
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message user';
        messageDiv.innerHTML = `<div class="message-bubble">${this.escapeHtml(message)}</div>`;
        this.messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
    }

    addBotMessage(message) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message bot';
        messageDiv.innerHTML = `<div class="message-bubble">${message}</div>`;
        this.messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
    }

    showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'chat-message bot typing-indicator-container';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = `
            <div class="message-bubble" style="background: rgba(45, 53, 72, 0.8); border: 1px solid rgba(99, 102, 241, 0.2);">
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;
        this.messagesContainer.appendChild(typingDiv);
        this.scrollToBottom();
    }

    removeTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    scrollToBottom() {
        setTimeout(() => {
            this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        }, 0);
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

// Initialize chatbot when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.heyAstamika = new HeyAstamika();
});
