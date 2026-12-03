
const seed = {
  courses: [
    {
      id:1,
      title:"Forex Beginner Masterclass",
      category:"Forex Trading",
      level:"Beginner",
      description:"Learn the foundations of forex trading, currency pairs and market structure.",
      status:"Published",
      modules:[
        {id:11,title:"Introduction to Forex",lessons:[
          {id:111,title:"What is Forex Trading?",url:"https://www.youtube.com/watch?v=SS7Nq1eQkqA",duration:"12 min",done:[]},
          {id:112,title:"Understanding Currency Pairs",url:"",duration:"15 min",done:[]}
        ]}
      ]
    },
    {
      id:2,
      title:"Technical Analysis",
      category:"Technical Analysis",
      level:"Intermediate",
      description:"Learn chart reading, support and resistance and technical analysis.",
      status:"Published",
      modules:[]
    }
  ],
  students:[
    {id:1,name:"Thabo Mokoena",email:"thabo@example.com",status:"Active"},
    {id:2,name:"Lerato Nkosi",email:"lerato@example.com",status:"Active"}
  ],
  requests:[],
  announcements:[]
};

let db = JSON.parse(localStorage.getItem("jeanyAcademy")) || seed;
let role = "admin";
let page = "dashboard";
let activeCourse = null;
let activeLesson = null;

const $ = id => document.getElementById(id);
const save = () => localStorage.setItem("jeanyAcademy",JSON.stringify(db));
const uid = () => Date.now()+Math.floor(Math.random()*1000);
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lessons = c => c.modules.flatMap(m=>m.lessons);
const course = id => db.courses.find(c=>c.id==id);
const request = (studentId,courseId) => db.requests.find(r=>r.studentId==studentId&&r.courseId==courseId);
const approved = id => db.requests.filter(r=>r.studentId==id&&r.status==="Approved");
const enrolledCourse = id => approved(id).map(r=>course(r.courseId)).filter(Boolean);

function toast(message){
  $("toast").textContent=message;
  $("toast").style.display="block";
  setTimeout(()=>$("toast").style.display="none",2500);
}

function openModal(title,html){
  $("modalTitle").textContent=title;
  $("modalBody").innerHTML=html;
  $("modal").classList.add("show");
}
function closeModal(){$("modal").classList.remove("show")}

function nav(){
  const items = role==="admin"
  ? [["dashboard","▦ Dashboard"],["students","♙ Students"],["courses","▤ Courses"],["requests","✉ Registrations"],["announcements","⚑ Announcements"],["settings","⚙ Settings"]]
  : [["dashboard","▦ Dashboard"],["browse","▤ Browse Courses"],["mycourses","♙ My Courses"],["announcements","⚑ Announcements"],["settings","⚙ Settings"]];

  $("navigation").innerHTML=items.map(([id,label])=>
    `<button class="nav-item ${page===id?"active":""}" data-page="${id}">${label}</button>`
  ).join("");

  document.querySelectorAll("[data-page]").forEach(b=>{
    b.onclick=()=>{page=b.dataset.page;render()};
  });
}

function render(){
  nav();
  $("pageTitle").textContent=page==="mycourses"?"My Courses":page.charAt(0).toUpperCase()+page.slice(1);
  document.querySelectorAll(".role").forEach(b=>b.classList.toggle("active",b.dataset.role===role));

  const pages={
    dashboard:role==="admin"?adminDashboard:studentDashboard,
    courses:adminCourses,
    students:adminStudents,
    requests:adminRequests,
    browse:studentBrowse,
    mycourses:studentCourses,
    announcements:showAnnouncements,
    settings:settings
  };
  $("view").innerHTML=(pages[page]||pages.dashboard)();
  bind();
}

function stats(label,value,icon){
 return `<div class="card"><div class="label">${label}</div><h1>${value}</h1><p>${icon}</p></div>`;
}

function adminDashboard(){
 const pending=db.requests.filter(r=>r.status==="Pending").length;
 const active=db.students.length;
 const totalLessons=db.courses.reduce((n,c)=>n+lessons(c).length,0);

 return `
 <div class="welcome">
  <div><h2>Welcome back, Mentor </h2><p>Manage your courses and students in one place.</p></div>
  <button class="btn" data-action="new-course">＋ New Course</button>
 </div>
 <div class="stats">
  ${stats("TOTAL STUDENTS",active,"Registered students")}
  ${stats("ACTIVE COURSES",db.courses.length,"Available courses")}
  ${stats("PENDING REQUESTS",pending,"Awaiting approval")}
  ${stats("TOTAL LESSONS",totalLessons,"Learning materials")}
 </div>
 <div class="grid">
  <div class="panel">
   <div class="panel-head"><h3>Recent Courses</h3><button class="btn secondary small" data-page="courses">View all</button></div>
   ${db.courses.slice(0,4).map(c=>`
    <div class="lesson"><div><b>${esc(c.title)}</b><p class="hint">${c.modules.length} modules · ${lessons(c).length} lessons</p></div><span class="badge green">${c.status}</span></div>
   `).join("")||'<div class="empty">No courses yet.</div>'}
  </div>
  <div class="panel">
   <h3>Pending Registrations</h3>
   ${db.requests.filter(r=>r.status==="Pending").slice(0,5).map(r=>{
    const s=db.students.find(x=>x.id===r.studentId);
    const c=course(r.courseId);
    return `<div class="lesson"><div><b>${esc(s?.name||"Student")}</b><p class="hint">${esc(c?.title||"Course")}</p></div><button class="btn small" data-action="approve" data-id="${r.id}">Approve</button></div>`;
   }).join("")||'<div class="empty">No pending requests.</div>'}
  </div>
 </div>`;
}

function adminCourses(){
 return `
 <div class="welcome"><div><h2>Course Management</h2><p>Create and manage your learning programmes.</p></div><button class="btn" data-action="new-course">＋ Add Course</button></div>
 <div class="course-grid">
 ${db.courses.map(c=>`
  <div class="course-card">
   <span class="badge green">${esc(c.level)}</span>
   <h3>${esc(c.title)}</h3>
   <p>${esc(c.description)}</p>
   <div class="course-meta"><span class="badge">${c.modules.length} Modules</span><span class="badge">${lessons(c).length} Lessons</span><span class="badge">${esc(c.status)}</span></div>
   <div class="actions">
    <button class="btn small" data-action="manage" data-id="${c.id}">Manage lessons</button>
    <button class="btn secondary small" data-action="edit" data-id="${c.id}">Edit</button>
    <button class="btn danger small" data-action="delete" data-id="${c.id}">Delete</button>
   </div>
  </div>`).join("")||'<div class="empty">Create your first course.</div>'}
 </div>`;
}

function adminStudents(){
 return `
 <div class="welcome"><div><h2>Students</h2><p>Manage registered academy students.</p></div><button class="btn" data-action="add-student">＋ Add Student</button></div>
 <div class="panel table-wrap">
 <table><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Action</th></tr></thead><tbody>
 ${db.students.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.email)}</td><td><span class="badge green">${s.status}</span></td><td><button class="btn danger small" data-action="remove-student" data-id="${s.id}">Remove</button></td></tr>`).join("")}
 </tbody></table>
 </div>`;
}

function adminRequests(){
 return `
 <div class="welcome"><div><h2>Course Registrations</h2><p>Review student enrolment requests.</p></div></div>
 <div class="panel table-wrap"><table>
 <thead><tr><th>Student</th><th>Course</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
 <tbody>
 ${db.requests.map(r=>{
  const s=db.students.find(x=>x.id===r.studentId);
  const c=course(r.courseId);
  return `<tr><td>${esc(s?.name||"Unknown")}</td><td>${esc(c?.title||"Deleted course")}</td><td>${r.date}</td><td>${r.status}</td><td>${r.status==="Pending"?`<button class="btn small" data-action="approve" data-id="${r.id}">Approve</button> <button class="btn danger small" data-action="reject" data-id="${r.id}">Reject</button>`:"—"}</td></tr>`;
 }).join("")||'<tr><td colspan="5" class="empty">No registrations yet.</td></tr>'}
 </tbody></table></div>`;
}

function studentDashboard(){
 const id=1;
 const mine=enrolledCourse(id);
 return `
 <div class="welcome"><div><h2>Welcome, Student 👋</h2><p>Continue learning and developing your trading knowledge.</p></div><button class="btn" data-page="browse">Browse Courses</button></div>
 <div class="stats">
 ${stats("AVAILABLE COURSES",db.courses.length,"Explore the academy")}
 ${stats("MY COURSES",mine.length,"Approved enrolments")}
 ${stats("PENDING REQUESTS",db.requests.filter(r=>r.studentId===id&&r.status==="Pending").length,"Awaiting approval")}
 ${stats("COMPLETED LESSONS",db.courses.reduce((n,c)=>n+lessons(c).filter(l=>l.done?.includes(id)).length,0),"Your learning progress")}
 </div>
 <div class="panel"><h3>My Learning</h3>${mine.map(c=>`<div class="lesson"><b>${esc(c.title)}</b><button class="btn small" data-action="open-course" data-id="${c.id}">Continue</button></div>`).join("")||'<div class="empty">You have not enrolled in a course yet.</div>'}</div>`;
}

function studentBrowse(){
 return `
 <div class="welcome"><div><h2>Explore Courses</h2><p>Discover available trading courses.</p></div></div>
 <div class="course-grid">
 ${db.courses.filter(c=>c.status==="Published").map(c=>{
  const r=request(1,c.id);
  return `<div class="course-card"><span class="badge green">${esc(c.level)}</span><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p><div class="course-meta"><span class="badge">${lessons(c).length} Lessons</span></div>
  ${r?`<span class="badge">${r.status}</span>`:`<button class="btn" data-action="enrol" data-id="${c.id}">Register for course</button>`}
  </div>`;
 }).join("")||'<div class="empty">No published courses available.</div>'}
 </div>`;
}

function studentCourses(){
 const mine=enrolledCourse(1);
 return `<div class="welcome"><div><h2>My Courses</h2><p>Your approved learning programmes.</p></div></div>
 ${mine.map(c=>`<div class="panel"><div class="panel-head"><h3>${esc(c.title)}</h3><button class="btn small" data-action="open-course" data-id="${c.id}">Open Course</button></div><p class="muted">${lessons(c).filter(l=>l.done?.includes(1)).length} of ${lessons(c).length} lessons completed</p><div class="progress"><span style="width:${lessons(c).length?lessons(c).filter(l=>l.done?.includes(1)).length/lessons(c).length*100:0}%"></span></div></div>`).join("")||'<div class="empty">You do not have any approved courses yet.</div>'}`;
}

function showAnnouncements(){
 return `
 <div class="welcome"><div><h2>Announcements</h2><p>Academy news and updates.</p></div>${role==="admin"?'<button class="btn" data-action="announcement">＋ New Announcement</button>':""}</div>
 ${db.announcements.map(a=>`<div class="panel"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="muted">${a.date}</small></div>`).join("")||'<div class="empty">No announcements available.</div>'}`;
}

function settings(){
 return `<div class="panel"><h2>Academy Settings</h2><p class="muted">JEANY TRADE ACADEMY</p><p>Role: ${role==="admin"?"Administrator":"Student"}</p><button class="btn secondary" data-action="reset">Reset demo data</button><p class="hint">This prototype stores its sample data in this browser.</p></div>`;
}

function courseForm(c=null){
 openModal(c?"Edit Course":"Create New Course",`
 <form id="courseForm">
 <div class="form-group"><label>Course title *</label><input class="field" name="title" required value="${esc(c?.title||"")}"></div>
 <div class="form-group"><label>Category</label><input class="field" name="category" value="${esc(c?.category||"Forex Trading")}"></div>
 <div class="form-group"><label>Skill level</label><select class="field" name="level"><option>Beginner</option><option ${c?.level==="Intermediate"?"selected":""}>Intermediate</option><option ${c?.level==="Advanced"?"selected":""}>Advanced</option></select></div>
 <div class="form-group"><label>Description</label><textarea class="field" name="description">${esc(c?.description||"")}</textarea></div>
 <div class="form-group"><label>Course status</label><select class="field" name="status"><option>Published</option><option ${c?.status==="Draft"?"selected":""}>Draft</option></select></div>
 <div class="actions"><button class="btn">Save Course</button><button type="button" class="btn secondary" data-action="close">Cancel</button></div>
 </form>`);
 $("courseForm").onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  const data={title:f.get("title"),category:f.get("category"),level:f.get("level"),description:f.get("description"),status:f.get("status")};
  if(c)Object.assign(c,data);
  else db.courses.push({...data,id:uid(),modules:[]});
  save();closeModal();render();toast("Course saved successfully.");
 };
}

function manageCourse(id){
 const c=course(id);
 if(!c)return;
 activeCourse=id;
 openModal(c.title,`
 <p class="muted">Manage course modules and video lessons.</p>
 ${c.modules.map(m=>`
 <div class="panel">
 <div class="panel-head"><b>${esc(m.title)}</b><button class="btn danger small" data-action="delete-module" data-id="${m.id}">Delete</button></div>
 ${m.lessons.map(l=>`<div class="lesson"><div><b>${esc(l.title)}</b><p class="hint">${esc(l.duration)}</p></div><div class="actions"><button class="btn secondary small" data-action="edit-lesson" data-id="${l.id}">Edit</button><button class="btn danger small" data-action="delete-lesson" data-id="${l.id}">×</button></div></div>`).join("")||'<p class="hint">No lessons added.</p>'}
 <button class="btn secondary small" data-action="add-lesson" data-id="${m.id}">＋ Add lesson</button>
 </div>`).join("")}
 <button class="btn" data-action="add-module" data-id="${id}">＋ Add Module</button>
 <p class="hint">Paste public YouTube or Vimeo links. This demo does not upload video files.</p>`);
}

function moduleForm(id){
 const name=prompt("Enter module name:");
 if(!name?.trim())return;
 course(id).modules.push({id:uid(),title:name.trim(),lessons:[]});
 save();manageCourse(id);
}

function lessonForm(moduleId,lesson=null){
 const c=course(activeCourse);
 const m=c.modules.find(m=>m.id==moduleId);
 openModal(lesson?"Edit Lesson":"Add Video Lesson",`
 <form id="lessonForm">
 <div class="form-group"><label>Lesson title *</label><input class="field" name="title" required value="${esc(lesson?.title||"")}"></div>
 <div class="form-group"><label>Video link</label><input class="field" type="url" name="url" value="${esc(lesson?.url||"")}" placeholder="https://www.youtube.com/watch?v=..."></div>
 <div class="form-group"><label>Duration</label><input class="field" name="duration" value="${esc(lesson?.duration||"10 min")}"></div>
 <button class="btn">Save Lesson</button>
 </form>`);
 $("lessonForm").onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  const data={title:f.get("title"),url:f.get("url"),duration:f.get("duration"),done:[]};
  if(lesson)Object.assign(lesson,data);
  else m.lessons.push({...data,id:uid()});
  save();manageCourse(activeCourse);toast("Lesson saved.");
 };
}

function addStudent(){
 openModal("Add Student",`
 <form id="studentForm">
 <div class="form-group"><label>Full name</label><input class="field" name="name" required></div>
 <div class="form-group"><label>Email address</label><input class="field" name="email" type="email" required></div>
 <button class="btn">Add Student</button>
 </form>`);
 $("studentForm").onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  db.students.push({id:uid(),name:f.get("name"),email:f.get("email"),status:"Active"});
  save();closeModal();render();toast("Student added.");
 };
}

function openLearning(id){
 const c=course(id);
 activeCourse=id;
 openModal(c.title,`
 ${c.modules.map(m=>`<h3>${esc(m.title)}</h3>
 ${m.lessons.map(l=>`
 <div class="lesson"><div><b>${esc(l.title)}</b><p class="hint">${esc(l.duration)}</p></div>
 <button class="btn small" data-action="play" data-id="${l.id}">Watch</button></div>`).join("")}`).join("")||'<p>No lessons available yet.</p>'}`);
}

function playLesson(id){
 const c=course(activeCourse);
 const l=lessons(c).find(x=>x.id==id);
 let embed="";
 if(l.url){
  const youtube=l.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  const vimeo=l.url.match(/vimeo\.com\/(\d+)/);
  if(youtube)embed=`<iframe width="100%" height="250" src="https://www.youtube-nocookie.com/embed/${youtube[1]}" allowfullscreen></iframe>`;
  else if(vimeo)embed=`<iframe width="100%" height="250" src="https://player.vimeo.com/video/${vimeo[1]}" allowfullscreen></iframe>`;
  else embed=`<p><a href="${esc(l.url)}" target="_blank" rel="noopener">Open video link</a></p>`;
 }
 openModal(l.title,`${embed||"<p class='hint'>No video link has been added.</p>"}<button class="btn" id="completeLesson">Mark as completed</button>`);
 $("completeLesson").onclick=()=>{
  l.done=l.done||[];
  if(!l.done.includes(1))l.done.push(1);
  save();closeModal();toast("Lesson marked completed.");render();
 };
}

function bind(){
 document.querySelectorAll("[data-action]").forEach(b=>{
  b.onclick=()=>{
   const id=b.dataset.id;
   switch(b.dataset.action){
    case"new-course":courseForm();break;
    case"edit":courseForm(course(id));break;
    case"manage":manageCourse(id);break;
    case"delete":
     if(confirm("Delete this course?")){
      db.courses=db.courses.filter(c=>c.id!=id);
      db.requests=db.requests.filter(r=>r.courseId!=id);
      save();render();toast("Course deleted.");
     }break;
    case"add-module":moduleForm(id);break;
    case"add-lesson":lessonForm(id);break;
    case"edit-lesson":{
     const c=course(activeCourse);
     const m=c.modules.find(m=>m.lessons.some(l=>l.id==id));
     const l=m.lessons.find(l=>l.id==id);
     lessonForm(m.id,l);break;
    }
    case"delete-module":
     if(confirm("Delete this module?")){
      const c=course(activeCourse);
      c.modules=c.modules.filter(m=>m.id!=id);
      save();manageCourse(activeCourse);
     }break;
    case"delete-lesson":
     if(confirm("Delete this lesson?")){
      const c=course(activeCourse);
      c.modules.forEach(m=>m.lessons=m.lessons.filter(l=>l.id!=id));
      save();manageCourse(activeCourse);
     }break;
    case"add-student":addStudent();break;
    case"remove-student":
     if(confirm("Remove student?")){
      db.students=db.students.filter(s=>s.id!=id);
      db.requests=db.requests.filter(r=>r.studentId!=id);
      save();render();
     }break;
    case"approve":{
     const r=db.requests.find(r=>r.id==id);
     r.status="Approved";save();render();toast("Registration approved.");break;
    }
    case"reject":{
     const r=db.requests.find(r=>r.id==id);
     r.status="Rejected";save();render();toast("Registration rejected.");break;
    }
    case"enrol":
     if(request(1,Number(id))){toast("You already registered.");break;}
     db.requests.push({id:uid(),studentId:1,courseId:Number(id),status:"Pending",date:new Date().toLocaleDateString()});
     save();render();toast("Registration submitted.");break;
    case"open-course":openLearning(id);break;
    case"play":playLesson(id);break;
    case"announcement":
     openModal("New Announcement",`<form id="announcementForm"><div class="form-group"><label>Title</label><input class="field" name="title" required></div><div class="form-group"><label>Message</label><textarea class="field" name="body" required></textarea></div><button class="btn">Publish</button></form>`);
     $("announcementForm").onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.target);
      db.announcements.push({id:uid(),title:f.get("title"),body:f.get("body"),date:new Date().toLocaleDateString()});
      save();closeModal();render();toast("Announcement published.");
     };break;
    case"reset":
     if(confirm("Reset all demo data?")){
      db=JSON.parse(JSON.stringify(seed));save();render();toast("Demo reset.");
     }break;
    case"close":closeModal();break;
   }
  };
 });
 document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>{page=b.dataset.page;closeModal();render()});
}

document.querySelectorAll(".role").forEach(b=>{
 b.onclick=()=>{
  role=b.dataset.role;
  page="dashboard";
  render();
 };
});

$("menu").onclick=()=>$("sidebar").classList.toggle("open");
$("close").onclick=closeModal;
$("modal").onclick=e=>{if(e.target.id==="modal")closeModal()};

save();
render();
