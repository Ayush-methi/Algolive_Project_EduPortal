
    const STORAGE = { USERS: 'edu_users_v1', COURSES: 'edu_courses_v1', AUTHS: 'edu_auth_v1' };

    function load(key){try{return JSON.parse(localStorage.getItem(key) || 'null')}catch(e){return null}}
    function save(key,val){localStorage.setItem(key, JSON.stringify(val))}

    // Initialize demo data if missing
    if(!load(STORAGE.COURSES)){
      const demoCourses = [
        {id:'c1',title:'Intro to JavaScript',desc:'Basics of JS & DOM',progress:{},quizzes:['q1']},
        {id:'c2',title:'HTML & CSS Fundamentals',desc:'Build responsive pages',progress:{},quizzes:[]},
        {id:'c3',title:'Data Structures (Basics)',desc:'Arrays, Linked Lists',progress:{},quizzes:['q2']}
      ];
      save(STORAGE.COURSES,demoCourses);
    }
    if(!load(STORAGE.USERS)){
      const demoUsers = [
        {id:'u_admin',email:'admin@edu.com',name:'Admin User',password:'admin',role:'admin',enrolled:[],progress:{}},
        {id:'u_student',email:'student@edu.com',name:'Student',password:'student',role:'student',enrolled:['c1'],progress:{c1:60}}
      ];
      save(STORAGE.USERS,demoUsers);
    }

    // Some sample quizzes
    const QUIZZES = {
      q1: {id:'q1',title:'JS Basics Quiz',courseId:'c1',questions:[
        {id:'q1a',q:'Which tag is used for JavaScript?',opts:['<script>','<js>','<code>'],ans:0},
        {id:'q1b',q:'How to select element by id?',opts:['getElementById','queryById','selectId'],ans:0}
      ]},
      q2: {id:'q2',title:'DS Quiz',courseId:'c3',questions:[
        {id:'q2a',q:'Array method to add at end?',opts:['push','pop','shift'],ans:0}
      ]}
    };

    let currentUser = null;

    function getUsers(){return load(STORAGE.USERS) || []}
    function setUsers(u){save(STORAGE.USERS,u)}

    function getCourses(){return load(STORAGE.COURSES) || []}
    function setCourses(c){save(STORAGE.COURSES,c)}

    function findUserByEmail(email){return getUsers().find(u=>u.email===email)}

    function login(email,password){
      const user = findUserByEmail(email);
      if(!user) return {ok:false,err:'No user found'};
      if(user.password !== password) return {ok:false,err:'Wrong password'};
      currentUser = user; save(STORAGE.AUTHS,{id:user.id}); return {ok:true,user};
    }
    function signup(email,password,name='New User'){
      if(findUserByEmail(email)) return {ok:false,err:'Email exists'};
      const users = getUsers();
      const id = 'u_'+Date.now().toString(36);
      const user = {id,email,password,name,role:'student',enrolled:[],progress:{}};
      users.push(user); setUsers(users); currentUser=user; save(STORAGE.AUTHS,{id:user.id}); return {ok:true,user};
    }
    function logout(){
      currentUser=null; localStorage.removeItem(STORAGE.AUTHS);
      showLogin();
    }

    function persistCurrentUser(){
      if(!currentUser) return;
      const users = getUsers(); const idx=users.findIndex(u=>u.id===currentUser.id);
      if(idx>=0) users[idx]=currentUser; else users.push(currentUser);
      setUsers(users);
    }

    function restoreSession(){
      const auth = load(STORAGE.AUTHS);
      if(!auth) return false;
      const users = getUsers(); const u = users.find(x=>x.id===auth.id);
      if(u){currentUser=u; return true}
      return false;
    }

    const nav = document.getElementById('nav');
    const viewArea = document.getElementById('viewArea');
    const views = {dashboard:document.getElementById('dashboardView'),courses:document.getElementById('coursesView'),quizzes:document.getElementById('quizzesView'),progress:document.getElementById('progressView'),profile:document.getElementById('profileView')}
    function switchView(key){
      for(const k in views){views[k].style.display = k===key ? '' : 'none'}
      [...nav.querySelectorAll('button')].forEach(b=>b.classList.toggle('active', b.dataset.view===key))
    }
    nav.addEventListener('click', e=>{
      if(e.target.dataset.view) switchView(e.target.dataset.view);
      if(e.target.id==='toggleAdminBtn'){toggleAdminMode();}
    });

    document.getElementById('menuToggle').addEventListener('click', ()=>document.getElementById('sidebar').classList.toggle('show'));

    function setTopProfile(){
      document.getElementById('topName').innerText = currentUser? currentUser.name : 'Guest';
      document.getElementById('avatar').src = `https://api.dicebear.com/6.x/identicon/svg?seed=${encodeURIComponent(currentUser?currentUser.name:'guest')}`;
      document.getElementById('welcomeTxt').innerText = currentUser ? `Hello, ${currentUser.name}. Manage your courses and track progress.` : 'Please login to begin.';
    }

    // Render course lists
    function renderCourseList(){
      const container = document.getElementById('courseList');
      container.innerHTML='';
      const courses = getCourses();
      courses.forEach(c=>{
        const el = document.createElement('div'); el.className='course card';
        el.innerHTML = `
          <div class="meta">
            <div style="min-width:10px;width:6px;height:42px;border-radius:6px;background:linear-gradient(180deg,var(--accent),var(--accent-2));margin-right:8px"></div>
            <div>
              <div style="font-weight:700">${c.title}</div>
              <div class="muted" style="margin-top:6px">${c.desc || ''}</div>
              <div style="margin-top:8px" class="muted">Quizzes: ${c.quizzes?.length || 0}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
            <div class="chip">${getEnrolledStatus(c.id)}</div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-enroll" data-id="${c.id}">${isEnrolled(c.id)?'Unenroll':'Enroll'}</button>
              <button class="btn ghost btn-open" data-id="${c.id}">Open</button>
            </div>
          </div>
        `;
        container.appendChild(el);
      });

      // events
      container.querySelectorAll('.btn-enroll').forEach(b=>{
        b.addEventListener('click', async ev=>{
          const id=ev.currentTarget.dataset.id; if(!ensureAuth()) return;
          toggleEnroll(id); renderEverything();
        });
      });
      container.querySelectorAll('.btn-open').forEach(b=>{
        b.addEventListener('click', ev=>openCourseModal(ev.currentTarget.dataset.id));
      });
    }

    function renderAllCourses(){
      const container = document.getElementById('allCourses'); container.innerHTML='';
      const courses = getCourses();
      courses.forEach(c=>{
        const d = document.createElement('div'); d.className='card';
        d.innerHTML = `<h3>${c.title}</h3><div class="muted">${c.desc || ''}</div><div style="margin-top:10px;display:flex;gap:8px"><button class="btn ghost btn-edit" data-id="${c.id}">Edit</button><button class="btn btn-delete" data-id="${c.id}">Delete</button></div>`;
        container.appendChild(d);
      });
      container.querySelectorAll('.btn-edit').forEach(b=>b.addEventListener('click',e=>openEditCourseModal(e.currentTarget.dataset.id)));
      container.querySelectorAll('.btn-delete').forEach(b=>{b.addEventListener('click',e=>{
        if(!confirm('Delete course?')) return; const id=e.currentTarget.dataset.id; removeCourse(id); renderEverything();
      })});
    }

    function renderEnrolled(){
      const container = document.getElementById('enrolledList'); container.innerHTML='';
      if(!currentUser || !currentUser.enrolled || currentUser.enrolled.length===0){container.innerHTML='<div class="muted">No enrolled courses yet.</div>';return;}
      getCourses().filter(c=>currentUser.enrolled.includes(c.id)).forEach(c=>{
        const p = currentUser.progress && currentUser.progress[c.id] ? currentUser.progress[c.id] : 0;
        const el = document.createElement('div'); el.className='course';
        el.innerHTML = `<div class="meta"><div><strong>${c.title}</strong><div class="muted">${c.desc || ''}</div></div></div><div style="width:220px"><div class="progress"><span style="width:${p}%"></span></div><div class="muted" style="margin-top:6px">${p}% completed</div></div>`;
        container.appendChild(el);
      });
    }

    // Quizzes view
    function renderQuizzes(){
      const container = document.getElementById('quizList'); container.innerHTML='';
      const courses = getCourses();
      const quizzes = [];
      courses.forEach(c=>{
        (c.quizzes||[]).forEach(qid=>{
          const q = QUIZZES[qid];
          if(q) quizzes.push({...q,courseTitle:c.title});
        });
      });
      if(quizzes.length===0){container.innerHTML='<div class="muted">No quizzes available.</div>';return;}
      quizzes.forEach(q=>{
        const el = document.createElement('div'); el.className='card';
        el.innerHTML = `<h3>${q.title}</h3><div class="muted">${q.courseTitle}</div><div style="margin-top:10px"><button class="btn" data-id="${q.id}">Start Quiz</button></div>`;
        container.appendChild(el);
      });
      container.querySelectorAll('.btn').forEach(b=>b.addEventListener('click',e=>startQuiz(e.currentTarget.dataset.id)));
    }

    // Progress view
    function renderProgressDetails(){
      const container = document.getElementById('progressDetails'); container.innerHTML='';
      if(!currentUser){container.innerHTML='<div class="muted">Login to see progress.</div>';return;}
      const courses = getCourses();
      const ul = document.createElement('div');
      courses.forEach(c=>{
        const p = currentUser.progress && currentUser.progress[c.id] ? currentUser.progress[c.id] : 0;
        const item = document.createElement('div'); item.className='card';
        item.innerHTML = `<h3>${c.title}</h3><div class="muted">Completion</div><div class="progress" style="margin-top:8px"><span style="width:${p}%"></span></div><div style="margin-top:8px">${p}%</div>`;
        ul.appendChild(item);
      });
      container.appendChild(ul);
    }

    // Profile
    function renderProfile(){
      if(!currentUser){document.getElementById('profileName').value='';document.getElementById('profileRole').value='student';return;}
      document.getElementById('profileName').value = currentUser.name;
      document.getElementById('profileRole').value = currentUser.role || 'student';
    }

    function renderEverything(){
      setTopProfile();
      renderCourseList();
      renderAllCourses();
      renderEnrolled();
      renderQuizzes();
      renderProgressDetails();
      renderProfile();
      updateOverallProgress();
    }

    function isEnrolled(courseId){ if(!currentUser) return false; return currentUser.enrolled && currentUser.enrolled.includes(courseId) }
    function getEnrolledStatus(courseId){ return isEnrolled(courseId) ? 'Enrolled' : 'Not Enrolled' }
    function toggleEnroll(courseId){
      if(!ensureAuth()) return;
      if(!currentUser.enrolled) currentUser.enrolled=[];
      if(isEnrolled(courseId)){
        currentUser.enrolled = currentUser.enrolled.filter(x=>x!==courseId);
      } else {
        currentUser.enrolled.push(courseId);
        // give a 0 progress entry
        if(!currentUser.progress) currentUser.progress={};
        currentUser.progress[courseId]=currentUser.progress[courseId]||0;
      }
      persistCurrentUser();
    }

    function addCourse(title,desc){
      const courses = getCourses();
      const id = 'c_'+Date.now().toString(36);
      courses.push({id,title,desc,quizzes:[]});
      setCourses(courses);
    }
    function removeCourse(id){ setCourses(getCourses().filter(c=>c.id!==id)); }
    function updateCourse(c){ const cs=getCourses(); const i=cs.findIndex(x=>x.id===c.id); if(i>=0)cs[i]=c; setCourses(cs); }

    const modals = document.getElementById('modals');
    function openCourseModal(id){
      const course = getCourses().find(c=>c.id===id); if(!course) return alert('Course not found');
      showModal(`<h2>${course.title}</h2><p class="muted">${course.desc || ''}</p>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="btn" id="modalEnroll">${isEnrolled(id)?'Unenroll':'Enroll'}</button>
          <button class="btn ghost" id="modalQuiz">Start Quiz(s)</button>
          <button class="btn ghost" id="modalClose">Close</button>
        </div>`);
      document.getElementById('modalEnroll').addEventListener('click', ()=>{
        toggleEnroll(id); closeModal(); renderEverything();
      });
      document.getElementById('modalQuiz').addEventListener('click', ()=>{
        closeModal();
        // start first quiz if any
        const qid = (course.quizzes||[])[0];
        if(qid) startQuiz(qid); else alert('No quizzes for this course');
      });
      document.getElementById('modalClose').addEventListener('click', closeModal);
    }

    function openEditCourseModal(id){
      const course = getCourses().find(c=>c.id===id);
      showModal(`<h2>Edit Course</h2>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
          <label>Title</label><input id="editTitle" value="${escapeHtml(course.title)}">
          <label>Description</label><textarea id="editDesc">${escapeHtml(course.desc || '')}</textarea>
          <div style="display:flex;gap:8px;margin-top:8px">
            <button class="btn" id="saveCourse">Save</button>
            <button class="btn ghost" id="cancelCourse">Cancel</button>
          </div>
        </div>`);
      document.getElementById('saveCourse').addEventListener('click', ()=>{
        course.title=document.getElementById('editTitle').value;
        course.desc=document.getElementById('editDesc').value;
        updateCourse(course); closeModal(); renderEverything();
      });
      document.getElementById('cancelCourse').addEventListener('click', closeModal);
    }

    function showModal(html){
      modals.innerHTML = `<div class="modal-backdrop"><div class="modal">${html}</div></div>`;
    }
    function closeModal(){ modals.innerHTML=''; }

    function startQuiz(qid){
      if(!ensureAuth()) return;
      const quiz = QUIZZES[qid];
      if(!quiz) return alert('Quiz missing');
      let idx=0, score=0;
      const ask = ()=>{
        const q = quiz.questions[idx];
        const opts = q.opts.map((o,i)=>`<button class="btn ghost opt" data-idx="${i}">${escapeHtml(o)}</button>`).join('');
        showModal(`<h2>${escapeHtml(quiz.title)}</h2><p class="muted">Question ${idx+1} of ${quiz.questions.length}</p><div style="margin-top:12px"><strong>${escapeHtml(q.q)}</strong></div><div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">${opts}</div><div style="margin-top:10px"><button class="btn ghost" id="closeQ">Cancel</button></div>`);
        document.querySelectorAll('.opt').forEach(b=>b.addEventListener('click', e=>{
          const sel = Number(e.currentTarget.dataset.idx);
          if(sel === q.ans) score++;
          idx++;
          if(idx < quiz.questions.length) ask(); else finish();
        }));
        document.getElementById('closeQ').addEventListener('click', ()=>{closeModal()});
      };
      const finish = ()=>{
        closeModal();
        const percent = Math.round((score / quiz.questions.length)*100);
        alert(`Quiz complete — score: ${score}/${quiz.questions.length} (${percent}%)`);
        // store in user progress (add to course progress)
        if(!currentUser.progress) currentUser.progress={};
        const old = currentUser.progress[quiz.courseId] || 0;
        // improve progress with quiz result (simple average with old)
        const newProg = Math.max(old, percent);
        currentUser.progress[quiz.courseId]=newProg;
        persistCurrentUser(); renderEverything();
      };
      ask();
    }

    function ensureAuth(){
      if(currentUser) return true;
      showLogin();
      return false;
    }

    function escapeHtml(s=''){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

    function updateOverallProgress(){
      const courses = getCourses();
      if(!currentUser){ document.getElementById('overallProgress').style.width='0%'; document.getElementById('overallPercent').innerText='0% completed'; return; }
      const vals = courses.map(c=> currentUser.progress && currentUser.progress[c.id] ? currentUser.progress[c.id] : 0 );
      const avg = vals.length ? Math.round(vals.reduce((a,b)=>a+b,0)/vals.length) : 0;
      document.getElementById('overallProgress').style.width = avg+'%';
      document.getElementById('overallPercent').innerText = avg + '% completed';
    }

    function toggleAdminMode(){
      if(!currentUser){ alert('Login to switch role.'); return; }
      currentUser.role = currentUser.role==='admin' ? 'student' : 'admin';
      persistCurrentUser();
      alert('Role switched to ' + currentUser.role);
      renderEverything();
    }

    /* ======================
         Event wiring: login, signup, profile, create course
       ====================== */
    const loginScreen = document.getElementById('loginScreen');
    document.getElementById('loginBtn').addEventListener('click', ()=>{
      const em = document.getElementById('loginEmail').value.trim();
      const pw = document.getElementById('loginPass').value;
      const r = login(em,pw);
      if(!r.ok){ alert(r.err); return; }
      loginScreen.style.display='none'; renderEverything();
    });
    document.getElementById('showSignup').addEventListener('click', ()=>{
      const em = prompt('Enter email for signup:'); if(!em) return;
      const pw = prompt('Choose a password:'); if(!pw) return;
      const name = prompt('Your name:') || 'New User';
      const r = signup(em,pw,name);
      if(!r.ok) return alert(r.err);
      alert('Signed up — logged in as ' + r.user.email);
      loginScreen.style.display='none'; renderEverything();
    });

    document.getElementById('logoutBtn').addEventListener('click', ()=>{
      if(confirm('Logout?')) logout();
    });

    document.getElementById('btnCreateCourse').addEventListener('click', ()=>{
      if(!ensureAuth() || currentUser.role !== 'admin'){ alert('Only admins can create courses. Switch to admin in profile or use toggle.'); return; }
      const title = prompt('Course title:'); if(!title) return;
      const desc = prompt('Short description:') || '';
      addCourse(title,desc); renderEverything();
    });

    document.getElementById('btnNewCourse').addEventListener('click', ()=>document.getElementById('btnCreateCourse').click());

    document.getElementById('btnEditProfile').addEventListener('click', ()=>switchView('profile'));
    document.getElementById('saveProfile').addEventListener('click', ()=>{
      if(!ensureAuth()) return;
      currentUser.name = document.getElementById('profileName').value || currentUser.name;
      currentUser.role = document.getElementById('profileRole').value;
      persistCurrentUser(); renderEverything(); alert('Profile saved');
    });
    document.getElementById('resetProfile').addEventListener('click', ()=>{ renderProfile(); });

    // small UI: menu toggle visibility on small screens
    const menuToggle = document.getElementById('menuToggle');
    function checkSmall(){ if(window.innerWidth<=860){ menuToggle.style.display='inline-block' } else { menuToggle.style.display='none'; document.getElementById('sidebar').classList.remove('show') } }
    window.addEventListener('resize', checkSmall); checkSmall();

    // quick create modal scaffold (if needed)
    document.getElementById('btnNewCourse').addEventListener('click', ()=>{ if(!ensureAuth() || currentUser.role!=='admin'){ alert('Only admins'); return;} openCreateCourseModal(); });
    function openCreateCourseModal(){
      showModal(`<h2>Create Course</h2><label>Title</label><input id="newTitle"><label style="margin-top:8px">Description</label><textarea id="newDesc"></textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="createNow">Create</button><button class="btn ghost" id="cancelCreate">Cancel</button></div>`);
      document.getElementById('createNow').addEventListener('click', ()=>{
        const t=document.getElementById('newTitle').value.trim(); const d=document.getElementById('newDesc').value.trim();
        if(!t) return alert('Title required'); addCourse(t,d); closeModal(); renderEverything();
      });
      document.getElementById('cancelCreate').addEventListener('click', closeModal);
    }

    // Utility: open login screen
    function showLogin(){ loginScreen.style.display='flex'; }

    // escape helper
    function escapeHtmlAttr(s=''){ return String(s).replaceAll('"','&quot;') }

    /* ======================
         boot
       ====================== */
    (function init(){
      // restore session if any
      if(!restoreSession()) showLogin();
      renderEverything();
    })();

    /* ======================
         small extra functions
       ====================== */
    document.addEventListener('click', (e)=>{
      // close sidebar on small screens when clicking outside
      if(window.innerWidth<=860 && !document.getElementById('sidebar').contains(e.target) && !document.getElementById('menuToggle').contains(e.target)){
        document.getElementById('sidebar').classList.remove('show');
      }
    });


