(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const setupView = $("#setupView");
  const sessionView = $("#sessionView");
  const toast = $("#toast");
  const setupStatus = $("#setupStatus");
  const answerStatus = $("#answerStatus");
  const shareStatus = $("#shareStatus");

  const relationshipLabels = {
    crush: "إعجاب أو تعارف",
    relationship: "علاقة عاطفية",
    friendship: "صداقة قريبة",
    unclear: "لسه بنحدد طبيعة العلاقة",
    other: "نوع آخر"
  };

  const questions = [
    {
      id: "feeling",
      title: "لما بتفكر في العلاقة، إيه الشعور الأقرب ليك؟",
      options: [
        ["calm", "راحة واطمئنان"],
        ["happy", "فرحة واهتمام"],
        ["confused", "حيرة وتفكير"],
        ["pressured", "ضغط أو توتر"],
        ["friendly", "ود وصداقة"],
        ["unclear", "مش قادر أحدد"]
      ]
    },
    {
      id: "listening",
      title: "لما تحتاج تتكلم عن حاجة مضايقاك، بتحس إنك مسموع؟",
      options: [
        ["often", "غالبًا آه"],
        ["sometimes", "أحيانًا"],
        ["rarely", "نادرًا"],
        ["unsure", "مش متأكد"]
      ]
    },
    {
      id: "boundaries",
      title: "هل تقدر تقول رأيك أو ترفض حاجة من غير ضغط؟",
      options: [
        ["yes", "أيوه، وحدودي محترمة"],
        ["sometimes", "أحيانًا"],
        ["no", "لا، بحس بضغط"],
        ["unsure", "مش عارف"]
      ]
    },
    {
      id: "communication",
      title: "التواصل والمبادرة بينكم شكلهم إيه؟",
      options: [
        ["balanced", "متوازن من الطرفين"],
        ["me", "أنا ببادر أكتر"],
        ["them", "الطرف التاني بيبادر أكتر"],
        ["irregular", "متقطع ومش واضح"]
      ]
    },
    {
      id: "conflict",
      title: "وقت الاختلاف، إيه اللي بيحصل غالبًا؟",
      options: [
        ["talk", "بنتكلم ونحاول نفهم"],
        ["pause", "بناخد وقت ونرجع نتكلم"],
        ["avoid", "بنسكت أو بنتجنب الموضوع"],
        ["pressure", "بيحصل لوم أو ضغط"]
      ]
    },
    {
      id: "need",
      title: "إيه أكتر حاجة محتاجها من العلاقة في الفترة دي؟",
      options: [
        ["honesty", "وضوح وصراحة"],
        ["space", "وقت ومساحة شخصية"],
        ["attention", "اهتمام وتواصل متوازن"],
        ["respect", "احترام الحدود"],
        ["definition", "تحديد شكل العلاقة"]
      ]
    },
    {
      id: "direction",
      title: "إيه اتجاه مشاعرك الحقيقي دلوقتي؟",
      options: [
        ["continue", "عايز أكمل بهدوء وأتعرف أكتر"],
        ["friendship", "أفضل تفضل صداقة"],
        ["need_time", "محتاج وقت أفكر"],
        ["end", "مش عايز أكمل"],
        ["unsure", "لسه مش محدد"]
      ]
    }
  ];

  const directionLabels = {
    continue: "عايز تكمل بهدوء",
    friendship: "تفضّل الصداقة",
    need_time: "محتاج وقت للتفكير",
    end: "مش عايز تكمل",
    unsure: "لسه مش محدد اتجاهك"
  };

  const feelingLabels = {
    calm: "راحة واطمئنان",
    happy: "فرحة واهتمام",
    confused: "حيرة وتفكير",
    pressured: "ضغط أو توتر",
    friendly: "ود وصداقة",
    unclear: "مشاعر لسه مش واضحة"
  };

  let client = null;
  let currentUser = null;
  let currentSession = null;
  let currentInviteCode = "";
  let currentParticipants = [];
  let currentAnswers = null;
  let currentReflection = null;
  let ownShared = false;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function setStatus(element, message, isError = false) {
    element.textContent = message || "";
    element.classList.toggle("error", Boolean(isError));
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function showSetup(message = "") {
    setupView.hidden = false;
    sessionView.hidden = true;
    if (message) setStatus(setupStatus, message);
  }

  function showSessionView() {
    setupView.hidden = true;
    sessionView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function getClient() {
    const config = window.SUPABASE_CONFIG || {};
    if (!config.url || !config.publishableKey) {
      throw new Error("ربط Supabase لسه ما اتعملش. محتاجين نحدد المشروع ونضيف Project URL وPublishable key.");
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("مكتبة Supabase ما اتحملتش. راجع اتصال الإنترنت وحاول تاني.");
    }
    if (!client) {
      client = window.supabase.createClient(config.url, config.publishableKey, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
      });
    }
    return client;
  }

  async function ensureAuth() {
    const supabase = getClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.user) {
      currentUser = data.session.user;
      return currentUser;
    }
    const result = await supabase.auth.signInAnonymously();
    if (result.error) {
      throw new Error("تعذر إنشاء جلسة آمنة. تأكد من تفعيل Anonymous Sign-Ins في Supabase: " + result.error.message);
    }
    currentUser = result.data.user;
    return currentUser;
  }

  function validProfile(name, age) {
    const cleanName = String(name || "").trim();
    const parsedAge = Number(age);
    if (!cleanName || cleanName.length > 24) throw new Error("اكتب اسمك الأول فقط، بحد أقصى 24 حرف.");
    if (!Number.isInteger(parsedAge) || parsedAge < 13 || parsedAge > 99) throw new Error("اكتب سن صحيح من 13 إلى 99.");
    return { name: cleanName, age: parsedAge };
  }

  function generateInviteCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const random = new Uint8Array(20);
    crypto.getRandomValues(random);
    return Array.from(random, (byte) => alphabet[byte % alphabet.length]).join("");
  }

  async function sha256Hex(text) {
    const bytes = new TextEncoder().encode(text.toUpperCase().trim());
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function setBusy(form, busy, text) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    if (busy) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = text || "جارٍ التنفيذ...";
    } else {
      button.disabled = false;
      if (button.dataset.originalText) button.textContent = button.dataset.originalText;
    }
  }

  async function createSession(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus(setupStatus, "");
    setBusy(form, true, "بنجهّز المساحة...");
    try {
      const profile = validProfile($("#createName").value, $("#createAge").value);
      const relationshipType = $("#relationshipType").value;
      if (!relationshipLabels[relationshipType]) throw new Error("اختار نوع العلاقة الأول.");
      const user = await ensureAuth();
      const inviteCode = generateInviteCode();
      const inviteHash = await sha256Hex(inviteCode);
      const supabase = getClient();
      const { data: session, error } = await supabase
        .from("love_sessions")
        .insert({
          created_by: user.id,
          relationship_type: relationshipType,
          invite_hash: inviteHash
        })
        .select("id,relationship_type,created_by,partner_user_id,expires_at")
        .single();
      if (error) throw error;

      const { error: profileError } = await supabase.from("love_participants").insert({
        session_id: session.id,
        user_id: user.id,
        display_name: profile.name,
        age: profile.age,
        role: "initiator"
      });
      if (profileError) throw profileError;

      localStorage.setItem("love_invite_" + session.id, inviteCode);
      currentInviteCode = inviteCode;
      await loadSession(session.id);
      showToast("المساحة اتعملت. انسخ رابط الدعوة وابعته للطرف التاني.");
    } catch (error) {
      setStatus(setupStatus, error.message || "حصل خطأ غير متوقع.", true);
    } finally {
      setBusy(form, false);
    }
  }

  async function joinSession(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus(setupStatus, "");
    setBusy(form, true, "بنتأكد من كود الدعوة...");
    try {
      const profile = validProfile($("#joinName").value, $("#joinAge").value);
      const inviteCode = $("#inviteCode").value.replace(/\s+/g, "").toUpperCase();
      if (inviteCode.length < 16) throw new Error("كود الدعوة غير مكتمل.");
      const user = await ensureAuth();
      const inviteHash = await sha256Hex(inviteCode);
      const supabase = getClient();
      const { data: sessionId, error } = await supabase.rpc("join_love_session", {
        p_invite_hash: inviteHash
      });
      if (error) throw error;

      const { data: existingProfile, error: existingProfileError } = await supabase
        .from("love_participants")
        .select("id")
        .eq("session_id", sessionId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (existingProfileError) throw existingProfileError;
      if (!existingProfile) {
        const { error: profileError } = await supabase.from("love_participants").insert({
          session_id: sessionId,
          user_id: user.id,
          display_name: profile.name,
          age: profile.age,
          role: "partner"
        });
        if (profileError) throw profileError;
      }
      await loadSession(sessionId);
      showToast("انضميت للمساحة. إجاباتك هتفضل خاصة بيك.");
    } catch (error) {
      setStatus(setupStatus, error.message || "تعذر الانضمام للمساحة.", true);
    } finally {
      setBusy(form, false);
    }
  }

  async function loadSession(sessionId) {
    const user = await ensureAuth();
    const supabase = getClient();
    const { data: session, error: sessionError } = await supabase
      .from("love_sessions")
      .select("id,relationship_type,created_by,partner_user_id,expires_at")
      .eq("id", sessionId)
      .single();
    if (sessionError) throw new Error("مش قادر أوصل للمساحة دي من الحساب الحالي. افتح رابط الدعوة أو استخدم نفس المتصفح اللي بدأت منه.");

    const { data: people, error: peopleError } = await supabase
      .from("love_participants")
      .select("user_id,display_name,age,role")
      .eq("session_id", sessionId);
    if (peopleError) throw peopleError;

    currentSession = session;
    currentUser = user;
    currentParticipants = people || [];
    currentInviteCode = localStorage.getItem("love_invite_" + sessionId) || "";
    currentAnswers = null;
    currentReflection = null;
    ownShared = false;

    const { data: answerRow, error: answerError } = await supabase
      .from("love_answers")
      .select("answers")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (answerError) throw answerError;
    if (answerRow?.answers) {
      currentAnswers = answerRow.answers;
      currentReflection = buildReflection(currentAnswers);
      ownShared = false;
    }

    history.replaceState({}, "", window.location.pathname + "?session=" + encodeURIComponent(sessionId));
    renderSession();
    showSessionView();
    await refreshSharedResults();
  }

  function renderSession() {
    $("#sessionSubtitle").textContent = "نوع العلاقة: " + (relationshipLabels[currentSession.relationship_type] || "غير محدد") + " — كل واحد يجاوب من وجهة نظره.";
    const people = currentParticipants.slice().sort((a, b) => a.role === "initiator" ? -1 : 1);
    $("#participantsList").innerHTML = people.map((person) =>
      '<div class="person-chip"><div><strong>' + escapeHtml(person.display_name) + '</strong><br><span>' + escapeHtml(person.age) + ' سنة</span></div><em>' + (person.user_id === currentUser.id ? "أنت" : (person.role === "initiator" ? "صاحب الدعوة" : "الطرف التاني")) + '</em></div>'
    ).join("") + (people.length < 2 ? '<div class="person-chip"><div><strong>مستنيين الطرف التاني</strong><br><span>هيظهر هنا بعد قبول الدعوة</span></div><em>في انتظار الانضمام</em></div>' : "");

    const isOwner = currentSession.created_by === currentUser.id;
    $("#inviteCodeLabel").textContent = currentInviteCode || (isOwner ? "اتحفظ قبل كده" : "تم الانضمام");
    $("#inviteHint").textContent = currentInviteCode
      ? "الكود ده صالح لدعوة شخص واحد، واحتفظ بيه في مكان آمن."
      : (isOwner ? "لو الكود ضاع، أنشئ مساحة جديدة. الكود مش بيتعرض من قاعدة البيانات." : "أنت انضميت للمساحة. كود الدعوة خاص بصاحب المساحة.");
    $("#copyInviteButton").disabled = !currentInviteCode;

    if (currentAnswers) {
      renderQuestions(currentAnswers);
      renderReflection(currentReflection);
      $("#reflectionPanel").hidden = false;
    } else {
      renderQuestions({});
      $("#reflectionPanel").hidden = true;
    }
  }

  function renderQuestions(saved) {
    $("#questions").innerHTML = questions.map((question, index) => {
      const options = question.options.map(([value, label]) => {
        const checked = saved[question.id] === value ? " checked" : "";
        return '<label class="option"><input type="radio" name="' + question.id + '" value="' + value + '"' + checked + ' required><span class="option-mark"></span><span>' + label + '</span></label>';
      }).join("");
      return '<fieldset class="question"><p class="question-title"><span class="question-index">' + String(index + 1).padStart(2, "0") + '</span>' + question.title + '</p><div class="option-grid">' + options + '</div></fieldset>';
    }).join("");
  }

  function collectAnswers() {
    const answers = {};
    for (const question of questions) {
      const selected = document.querySelector('input[name="' + question.id + '"]:checked');
      if (!selected) throw new Error("جاوب على كل الأسئلة قبل الحفظ.");
      answers[question.id] = selected.value;
    }
    return answers;
  }

  function buildReflection(answers) {
    const notes = [];
    notes.push("الشعور الأقرب ليك حاليًا هو: " + (feelingLabels[answers.feeling] || "غير محدد") + ".");
    notes.push("اتجاهك المعلن دلوقتي: " + (directionLabels[answers.direction] || "غير محدد") + ".");

    if (answers.boundaries === "no") {
      notes.push("خد بالك من حدودك: من حقك تقول لأ وتعبّر عن رأيك من غير ضغط. احترام الرفض والحدود شرط أساسي في أي علاقة سليمة.");
    } else if (answers.boundaries === "sometimes") {
      notes.push("محتاجين وضوح أكتر في احترام الحدود. اتكلم عن اللي يريحك واللي مش مناسب ليك، وخلي الرفض مقبول من الطرفين.");
    } else if (answers.boundaries === "yes") {
      notes.push("إجابتك بتشير إنك حاسس إن حدودك مسموعة حاليًا؛ حافظوا على الوضوح ده.");
    }

    if (answers.listening === "rarely") {
      notes.push("إحساسك إنك مش مسموع بشكل كفاية يستحق حوار هادي ومباشر.");
    } else if (answers.listening === "often") {
      notes.push("إحساسك إنك مسموع نقطة إيجابية في التواصل بينكم.");
    }

    if (answers.communication === "me" || answers.communication === "them" || answers.communication === "irregular") {
      notes.push("ممكن يكون فيه اختلاف في المبادرة أو انتظام التواصل. الأفضل تتفقوا على توقعات واقعية تناسب الطرفين.");
    } else {
      notes.push("شايف إن التواصل متوازن، وده شيء ممكن تحافظوا عليه بالاستمرار في السؤال والاستماع.");
    }

    if (answers.conflict === "pressure") {
      notes.push("لو الخلاف بيتحول لضغط أو لوم، وقفوا النقاش وقت التوتر وارجعوا له فقط لما يبقى فيه احترام وأمان.");
    } else if (answers.conflict === "avoid") {
      notes.push("تجنب الخلاف ممكن يسيب أسئلة معلقة؛ اختاروا وقت مناسب للكلام من غير إجبار.");
    } else if (answers.conflict === "talk" || answers.conflict === "pause") {
      notes.push("قدرتكم على الحوار أو أخذ وقت ثم الرجوع للنقاش ممكن تساعد في حل الاختلافات بهدوء.");
    }

    const needLabels = {
      honesty: "الوضوح والصراحة",
      space: "الوقت والمساحة الشخصية",
      attention: "الاهتمام والتواصل المتوازن",
      respect: "احترام الحدود",
      definition: "تحديد شكل العلاقة"
    };
    notes.push("الاحتياج الأوضح عندك حاليًا: " + (needLabels[answers.need] || "غير محدد") + ".");

    const summary = notes.join(" ");
    return {
      title: directionLabels[answers.direction] || "قراءة مشاعرك الحالية",
      summary,
      direction: answers.direction
    };
  }

  function renderReflection(reflection) {
    if (!reflection) return;
    $("#reflectionTitle").textContent = reflection.title;
    $("#reflectionText").textContent = reflection.summary + "\n\nدي قراءة لإجاباتك أنت في الوقت الحالي، مش حكم على نية الشخص التاني.";
    $("#shareButton").textContent = ownShared ? "إلغاء مشاركة الملخص" : "مشاركة الملخص";
  }

  async function saveAnswers(event) {
    event.preventDefault();
    setStatus(answerStatus, "");
    const button = $("#answersForm button[type='submit']");
    button.disabled = true;
    const original = button.textContent;
    button.textContent = "بنحفظ إجاباتك...";
    try {
      const answers = collectAnswers();
      const supabase = getClient();
      const reflection = buildReflection(answers);
      const { error } = await supabase.from("love_answers").upsert({
        session_id: currentSession.id,
        user_id: currentUser.id,
        answers,
        updated_at: new Date().toISOString()
      }, { onConflict: "session_id,user_id" });
      if (error) throw error;

      if (ownShared) {
        const { error: revokeError } = await supabase.from("love_shared_results").delete()
          .eq("session_id", currentSession.id).eq("user_id", currentUser.id);
        if (revokeError) throw revokeError;
        ownShared = false;
      }

      currentAnswers = answers;
      currentReflection = reflection;
      $("#reflectionPanel").hidden = false;
      renderReflection(reflection);
      setStatus(answerStatus, "إجاباتك اتحفظت، وملخصك الشخصي جاهز.");
      await refreshSharedResults();
      $("#reflectionPanel").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      setStatus(answerStatus, error.message || "تعذر حفظ الإجابات.", true);
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  }

  async function toggleShare() {
    if (!currentAnswers || !currentReflection) {
      setStatus(shareStatus, "احفظ إجاباتك الأول عشان يبقى عندك ملخص.", true);
      return;
    }
    const button = $("#shareButton");
    button.disabled = true;
    setStatus(shareStatus, "");
    try {
      const supabase = getClient();
      if (ownShared) {
        const { error } = await supabase.from("love_shared_results").delete()
          .eq("session_id", currentSession.id).eq("user_id", currentUser.id);
        if (error) throw error;
        ownShared = false;
        setStatus(shareStatus, "تم إلغاء مشاركة ملخصك.");
      } else {
        const { error } = await supabase.from("love_shared_results").upsert({
          session_id: currentSession.id,
          user_id: currentUser.id,
          direction: currentReflection.direction,
          summary: currentReflection.summary,
          shared_at: new Date().toISOString()
        }, { onConflict: "session_id,user_id" });
        if (error) throw error;
        ownShared = true;
        setStatus(shareStatus, "ملخصك اتشارك مع الطرف التاني فقط.");
      }
      renderReflection(currentReflection);
      await refreshSharedResults();
    } catch (error) {
      setStatus(shareStatus, error.message || "تعذر تحديث المشاركة.", true);
    } finally {
      button.disabled = false;
    }
  }

  async function refreshSharedResults() {
    const { data, error } = await getClient().from("love_shared_results")
      .select("user_id,direction,summary,shared_at")
      .eq("session_id", currentSession.id);
    if (error) throw error;
    const rows = data || [];
    const partner = rows.find((row) => row.user_id !== currentUser.id);
    const myRow = rows.find((row) => row.user_id === currentUser.id);
    ownShared = Boolean(myRow);
    if (currentReflection) renderReflection(currentReflection);

    const panel = $("#partnerPanel");
    const box = $("#partnerSummary");
    const comparison = $("#comparisonNote");
    if (!partner) {
      panel.hidden = true;
      return;
    }

    const partnerProfile = currentParticipants.find((person) => person.user_id === partner.user_id);
    box.innerHTML = '<strong>' + escapeHtml(partnerProfile ? partnerProfile.display_name : "الطرف التاني") + ' اختار يشارك الملخص ده</strong><p><b>اتجاه المشاعر:</b> ' + escapeHtml(directionLabels[partner.direction] || "غير محدد") + '</p><p>' + escapeHtml(partner.summary) + '</p>';
    panel.hidden = false;

    if (myRow) {
      comparison.hidden = false;
      if (myRow.direction === partner.direction) {
        comparison.textContent = "الاتجاه اللي كل واحد شاركه متقارب حاليًا. ده مؤشر على وضوح مشترك في الإجابات، مش ضمان لاستمرار العلاقة.";
      } else {
        comparison.textContent = "الاتجاه اللي اتشارك مختلف حاليًا. الاختلاف مش معناه إن حد غلط؛ المهم تتكلموا بصراحة وتحترموا احتياج كل طرف من غير ضغط.";
      }
    } else {
      comparison.hidden = true;
    }
  }

  async function copyInvite() {
    if (!currentInviteCode || !currentSession) return;
    const url = window.location.origin + window.location.pathname + "?join=" + encodeURIComponent(currentInviteCode);
    try {
      await navigator.clipboard.writeText(url);
      showToast("رابط الدعوة اتنسخ.");
    } catch {
      window.prompt("انسخ رابط الدعوة:", url);
    }
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get("join");
    const sessionId = params.get("session");
    if (joinCode) {
      $("#inviteCode").value = joinCode;
      $("#joinName").focus();
      setStatus(setupStatus, "اكتب اسمك الأول وسنك، وبعدها انضم للمساحة.");
    }
    if (sessionId) {
      try {
        await loadSession(sessionId);
      } catch (error) {
        showSetup(error.message || "افتح رابط الدعوة أو استخدم نفس المتصفح اللي بدأت منه.");
      }
    }
  }

  $("#createForm").addEventListener("submit", createSession);
  $("#joinForm").addEventListener("submit", joinSession);
  $("#answersForm").addEventListener("submit", saveAnswers);
  $("#shareButton").addEventListener("click", toggleShare);
  $("#copyInviteButton").addEventListener("click", copyInvite);
  $("#backButton").addEventListener("click", () => {
    showSetup("تقدر ترجع للمساحة من رابطها في نفس المتصفح.");
  });

  init();
})();