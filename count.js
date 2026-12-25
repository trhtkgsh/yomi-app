// Counts the entries to the site: which page was opened, and nothing else. What an address carries after the page (an invitation to a personal yomi, a subject in the guide) is not sent, there are no cookies, and nothing is kept in the browser.
// The number of the site in Umami comes from its settings, where the entries are seen: https://cloud.umami.is . It is not a secret: every page shows it. Without it nothing is sent.
(function(){
  var id='64494ea7-3468-423b-a812-ef2f8a053ad2',base='/yomi-app';
  if(!id||location.hostname!=='trhtkgsh.github.io'||location.pathname.indexOf(base+'/')!==0)return;
  var page=location.pathname.slice(base.length).replace(/index\.html$/,'');
  fetch('https://gateway.umami.is/api/send',{method:'POST',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type:'event',payload:{website:id,hostname:location.hostname,url:page,title:document.title}})}).catch(function(){});
})();
