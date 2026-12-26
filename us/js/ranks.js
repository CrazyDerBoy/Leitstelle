/* Dispatch USA – Bundesstaaten, Dienstgrade und Laufbahnen
   State Police: für die in SP_VERIFIED genannten Staaten geprüft (Wikipedia „Police ranks of the United States“, Stand Dez. 2026),
   für alle übrigen gilt das in den USA übliche Schema. Fire Department: Chicago geprüft, sonst übliches Schema.
   Coast Guard und National Guard: Dienstgrade der U.S. Streitkräfte (E-1 bis E-9). */
const STATES = {
 AL:['Alabama','Alabama Highway Patrol'],AK:['Alaska','Alaska State Troopers'],AZ:['Arizona','Arizona Highway Patrol'],AR:['Arkansas','Arkansas State Police'],CA:['Kalifornien','California Highway Patrol'],CO:['Colorado','Colorado State Patrol'],CT:['Connecticut','Connecticut State Police'],DE:['Delaware','Delaware State Police'],DC:['Washington, D.C.','U.S. Park Police'],FL:['Florida','Florida Highway Patrol'],
 GA:['Georgia','Georgia State Patrol'],HI:['Hawaii','Hawaii Department of Law Enforcement'],ID:['Idaho','Idaho State Police'],IL:['Illinois','Illinois State Police'],IN:['Indiana','Indiana State Police'],IA:['Iowa','Iowa State Patrol'],KS:['Kansas','Kansas Highway Patrol'],KY:['Kentucky','Kentucky State Police'],LA:['Louisiana','Louisiana State Police'],ME:['Maine','Maine State Police'],
 MD:['Maryland','Maryland State Police'],MA:['Massachusetts','Massachusetts State Police'],MI:['Michigan','Michigan State Police'],MN:['Minnesota','Minnesota State Patrol'],MS:['Mississippi','Mississippi Highway Patrol'],MO:['Missouri','Missouri State Highway Patrol'],MT:['Montana','Montana Highway Patrol'],NE:['Nebraska','Nebraska State Patrol'],NV:['Nevada','Nevada Highway Patrol'],NH:['New Hampshire','New Hampshire State Police'],
 NJ:['New Jersey','New Jersey State Police'],NM:['New Mexico','New Mexico State Police'],NY:['New York','New York State Police'],NC:['North Carolina','North Carolina State Highway Patrol'],ND:['North Dakota','North Dakota Highway Patrol'],OH:['Ohio','Ohio State Highway Patrol'],OK:['Oklahoma','Oklahoma Highway Patrol'],OR:['Oregon','Oregon State Police'],PA:['Pennsylvania','Pennsylvania State Police'],RI:['Rhode Island','Rhode Island State Police'],
 SC:['South Carolina','South Carolina Highway Patrol'],SD:['South Dakota','South Dakota Highway Patrol'],TN:['Tennessee','Tennessee Highway Patrol'],TX:['Texas','Texas Highway Patrol'],UT:['Utah','Utah Highway Patrol'],VT:['Vermont','Vermont State Police'],VA:['Virginia','Virginia State Police'],WA:['Washington','Washington State Patrol'],WV:['West Virginia','West Virginia State Police'],WI:['Wisconsin','Wisconsin State Patrol'],WY:['Wyoming','Wyoming Highway Patrol']
};
for(const k in STATES) STATES[k]={name:STATES[k][0],ls:'911 Communications Center',sp:STATES[k][1]};
const STATE_BY_NAME = Object.fromEntries(Object.entries(STATES).map(([k,v])=>[v.name,k]));
Object.assign(STATE_BY_NAME,{California:'CA','District of Columbia':'DC','Vereinigte Staaten':undefined});
const POLICE_TWO_TIER = [];
const RANK_XP = [0,40,110,220,380,600,880,1250,1700,2250,2900,3700,4700,6000,7600,9500];

/* Kurzschreibweise: 'Titel>Titel>…', Lehrgang mit ! */
const LAD_ = s => s.split('>').map(x=>{ const [t,c]=x.trim().split('!'); return c?[t,c]:[t]; });
const SG='Sergeant School', CC_='Command College';
/* Ab Sergeant ist die Sergeant School Pflicht, ab Captain das Command College */
const law_ = s => LAD_(s).map(([t])=>/Captain|Major|Chief|Colonel|Commissioner|Director|Commander|Inspector$|Superintendent/.test(t)&&!/^Sergeant/.test(t)?[t,CC_]:/Sergeant|Lieutenant/.test(t)?[t,SG]:[t]);
const SP_ = {
 AL:'Trooper>Senior Trooper>Corporal>Sergeant>Lieutenant>Captain>Chief>Assistant Director>Director',AZ:'Trooper>Sergeant>Captain>Major>Assistant Director>Deputy Director>Director',
 CA:'Cadet>Officer>Sergeant>Lieutenant>Captain>Assistant Chief>Chief>Assistant Commissioner>Deputy Commissioner>Commissioner',CO:'Trooper>Master Trooper>Corporal>Sergeant>Master Sergeant>Sergeant Major>Captain>Major>Lieutenant Colonel>Deputy Chief>Colonel',
 DE:'Trooper>Trooper First Class>Corporal>Corporal Grade One>Senior Corporal>Master Corporal>Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',FL:'Recruit>Trooper>Trooper Specialist>Trooper First Class>Senior Trooper>Master Trooper>Corporal>Sergeant>Lieutenant>Captain>Major>Chief>Lieutenant Colonel>Colonel',
 KS:'Trooper Trainee>Trooper>Master Trooper>Technical Trooper>Lieutenant>Captain>Major>Assistant Superintendent>Superintendent',LA:'Cadet>Trooper>Trooper First Class>Senior Trooper>Master Trooper>Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',
 MD:'Trooper>Trooper First Class>Senior Trooper>Master Trooper>Corporal>Sergeant>Detective Sergeant>First Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',MO:'Recruit>Trooper>Corporal>Sergeant>Master Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',
 NV:'Trooper>Sergeant>Lieutenant>Captain>Major>Assistant Chief>Chief',TX:'Probationary Trooper>Trooper>Corporal>Sergeant>Master Sergeant>Lieutenant>Captain>Major>Chief>Deputy Director>Director',OK:'Cadet>Trooper>Lieutenant>Captain>Major>Deputy Chief>Assistant Chief>Chief>Assistant Commissioner>Commissioner',
 PA:'Cadet>Trooper>Trooper First Class>Corporal>Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',SC:'Trooper>Trooper First Class>Lance Corporal>Master Trooper>Corporal>Sergeant>First Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',
 VT:'Trooper Probationary>Trooper>Corporal>Sergeant>Senior Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel',WA:'Trooper Cadet>State Trooper>Sergeant>Lieutenant>Captain>Assistant Chief>Deputy Chief>Chief'
};
const SP_VERIFIED = Object.keys(SP_);
SP_._='Trooper Trainee>Trooper>Trooper First Class>Master Trooper>Corporal>Sergeant>Lieutenant>Captain>Major>Lieutenant Colonel>Colonel';
SP_.DC='Recruit>Officer>Master Patrol Officer>Sergeant>Lieutenant>Captain>Major>Deputy Chief>Assistant Chief>Chief of Police';
SP_.HI='Recruit>Law Enforcement Officer>Senior Officer>Sergeant>Lieutenant>Captain>Major>Deputy Director>Director';
/* City Police: große Behörden mit eigener Leiter, sonst das übliche Schema */
const PD_ = {
 'New York City':['NYPD','Probationary Police Officer>Police Officer>Detective>Sergeant>Lieutenant>Captain>Deputy Inspector>Inspector>Deputy Chief>Assistant Chief>Bureau Chief>Chief of Department'],
 'Los Angeles':['LAPD','Police Officer I>Police Officer II>Police Officer III>Sergeant I>Sergeant II>Lieutenant I>Lieutenant II>Captain I>Captain II>Captain III>Commander>Deputy Chief>Assistant Chief>Chief of Police'],
 'Chicago':['CPD','Probationary Police Officer>Police Officer>Detective>Sergeant>Lieutenant>Captain>Commander>Deputy Chief>Chief>First Deputy Superintendent>Superintendent'],
 'Philadelphia':['PPD','Police Recruit>Police Officer>Corporal>Sergeant>Lieutenant>Captain>Inspector>Chief Inspector>Deputy Commissioner>Commissioner'],
 'Houston':['HPD','Probationary Police Officer>Police Officer>Senior Police Officer>Sergeant>Lieutenant>Commander>Assistant Chief>Executive Assistant Chief>Chief of Police'],
 _:['Police','Probationary Police Officer>Police Officer>Senior Police Officer>Corporal>Sergeant>Lieutenant>Captain>Major>Deputy Chief>Assistant Chief>Chief of Police']
};
const DO='Driver/Operator',F1='Fire Officer I',F2='Fire Officer II',CO_='Chief Officer';
const FD_ = {
 'New York City':['FDNY',[['Probationary Firefighter'],['Firefighter'],['Lieutenant',F1],['Captain',F1],['Battalion Chief',F2],['Deputy Chief',CO_],['Deputy Assistant Chief',CO_],['Assistant Chief',CO_],['Chief of Department',CO_]]],
 'Los Angeles':['LAFD',[['Firefighter I'],['Firefighter II'],['Firefighter III'],['Apparatus Operator',DO],['Engineer',DO],['Captain I',F1],['Captain II',F1],['Battalion Chief',F2],['Assistant Chief',CO_],['Deputy Chief',CO_],['Fire Chief',CO_]]],
 'Chicago':['CFD',[['Candidate Firefighter'],['Firefighter/EMT'],['Engineer',DO],['Lieutenant',F1],['Captain',F1],['Battalion Chief',F2],['Deputy District Chief',CO_],['District Chief',CO_],['First Deputy Commissioner',CO_],['Fire Commissioner',CO_]]],
 _:['Fire',[['Probationary Firefighter'],['Firefighter'],['Senior Firefighter'],['Driver Engineer',DO],['Lieutenant',F1],['Captain',F1],['Battalion Chief',F2],['Division Chief',CO_],['Assistant Chief',CO_],['Deputy Chief',CO_],['Fire Chief',CO_]]]
};
const LADDERS_ = {
 vfd:[['Probationary Member'],['Volunteer Firefighter'],['Senior Firefighter'],['Chauffeur',DO],['Second Lieutenant',F1],['First Lieutenant',F1],['Captain',F1],['Assistant Chief',F2],['Deputy Chief',F2],['Fire Chief',CO_]],
 wf:[['Firefighter Type 2'],['Firefighter Type 1'],['Senior Firefighter'],['Squad Boss'],['Engine Captain','Engine Boss'],['Crew Superintendent','Engine Boss'],['Battalion Chief','Incident Commander'],['Division Chief','Incident Commander'],['Fire Management Officer','Incident Commander']],
 rd:[['Probationary EMT'],['EMT'],['Advanced EMT'],['Paramedic','Paramedic'],['Senior Paramedic','Paramedic'],['Field Training Officer','Paramedic'],['EMS Lieutenant','EMS Officer'],['EMS Captain','EMS Officer'],['EMS Battalion Chief','EMS Officer'],['Deputy EMS Chief','EMS Officer'],['EMS Chief','EMS Officer']],
 so:law_('Deputy Recruit>Deputy Sheriff>Senior Deputy>Master Deputy>Corporal>Sergeant>Lieutenant>Captain>Major>Chief Deputy>Undersheriff'),
 fbi:[['New Agent'],['Special Agent'],['Senior Special Agent'],['Supervisory Special Agent','Supervisory Agent'],['Supervisory Senior Resident Agent','Supervisory Agent'],['Assistant Special Agent in Charge','Supervisory Agent'],['Special Agent in Charge','Supervisory Agent']],
 dea:[['Basic Agent Trainee'],['Special Agent'],['Senior Special Agent'],['Group Supervisor','Supervisory Agent'],['Resident Agent in Charge','Supervisory Agent'],['Assistant Special Agent in Charge','Supervisory Agent'],['Special Agent in Charge','Supervisory Agent']],
 usms:[['Deputy U.S. Marshal Trainee'],['Deputy U.S. Marshal'],['Senior Deputy U.S. Marshal'],['Senior Inspector'],['Supervisory Deputy U.S. Marshal','Supervisory Agent'],['Assistant Chief Deputy U.S. Marshal','Supervisory Agent'],['Chief Deputy U.S. Marshal','Supervisory Agent']],
 usss:[['Special Agent Trainee'],['Special Agent'],['Senior Special Agent'],['Assistant to the Special Agent in Charge','Supervisory Agent'],['Assistant Special Agent in Charge','Supervisory Agent'],['Deputy Special Agent in Charge','Supervisory Agent'],['Special Agent in Charge','Supervisory Agent']],
 cbp:[['Border Patrol Trainee'],['Border Patrol Agent'],['Senior Border Patrol Agent'],['Supervisory Border Patrol Agent','Supervisory Agent'],['Watch Commander','Supervisory Agent'],['Deputy Patrol Agent in Charge','Supervisory Agent'],['Patrol Agent in Charge','Supervisory Agent'],['Deputy Chief Patrol Agent','Supervisory Agent'],['Chief Patrol Agent','Supervisory Agent']],
 cg:[['Seaman Recruit'],['Seaman Apprentice'],['Seaman'],['Petty Officer 3rd Class','Petty Officer School'],['Petty Officer 2nd Class','Petty Officer School'],['Petty Officer 1st Class','Petty Officer School'],['Chief Petty Officer','Chief Petty Officer Academy'],['Senior Chief Petty Officer','Chief Petty Officer Academy'],['Master Chief Petty Officer','Chief Petty Officer Academy']],
 pr:[['Ranger Recruit'],['Park Ranger'],['Senior Park Ranger'],['Lead Park Ranger'],['Supervisory Park Ranger',SG],['District Ranger',SG],['Deputy Chief Ranger',CC_],['Chief Ranger',CC_]],
 sar:[['SAR Trainee'],['SAR Technician III'],['SAR Technician II'],['SAR Technician I'],['Team Leader','SAR Team Leader'],['Operations Leader','SAR Team Leader'],['SAR Coordinator','Incident Commander']],
 me:[['Forensic Technician'],['Medicolegal Death Investigator I'],['Medicolegal Death Investigator II'],['Senior Death Investigator'],['Supervising Investigator','Forensic Specialist'],['Chief Investigator','Forensic Specialist']],
 ac:[['Animal Control Trainee'],['Animal Control Officer I'],['Animal Control Officer II'],['Senior Animal Control Officer'],['Animal Control Supervisor','Animal Control Supervisor'],['Animal Services Director','Animal Control Supervisor']],
 dot:[['Maintenance Worker Trainee'],['Maintenance Worker I'],['Maintenance Worker II'],['Equipment Operator'],['Crew Leader','Crew Leader'],['Roadway Supervisor','Crew Leader'],['Maintenance Superintendent','Crew Leader'],['District Engineer','Crew Leader']],
 ut:[['Apprentice'],['Utility Technician'],['Journeyman'],['Senior Journeyman'],['Crew Leader','Crew Leader'],['Foreman','Crew Leader'],['General Foreman','Crew Leader'],['Operations Manager','Crew Leader']],
 em:[['Emergency Management Intern'],['Emergency Management Assistant'],['Emergency Management Specialist'],['Senior Specialist'],['Emergency Management Coordinator','Emergency Manager'],['Deputy Director','Emergency Manager'],['Emergency Management Director','Emergency Manager']],
 ng:[['Private'],['Private Second Class'],['Private First Class'],['Specialist'],['Sergeant','NCO Academy'],['Staff Sergeant','NCO Academy'],['Sergeant First Class','NCO Academy'],['Master Sergeant','Senior Leader Course'],['Sergeant Major','Senior Leader Course'],['Command Sergeant Major','Senior Leader Course']]
};
LADDERS_.atf=LADDERS_.dea;
/* Nur für gemeinsam genutzten Code vorhanden */
const FF={_:LADDERS_.vfd}, FF_VERIFIED=[], RD_ORDER=[]; function bfLadder(){ return FD_._[1]; } function polLadder(){ return law_(PD_._[1]); }

/* Spieler: Funktion im 911 Center und Zertifizierung, nach Level */
const PLAYER_RANKS = [[1,'Telecommunicator Trainee',0],[3,'Telecommunicator I',1],[5,'Telecommunicator II',2],[7,'Fire & EMS Dispatcher',3],[9,'Police Dispatcher',4],[11,'Communications Training Officer',5],[13,'Lead Dispatcher',5],[15,'Shift Supervisor',6],[17,'Senior Shift Supervisor',6],[20,'Operations Manager',7],[23,'Assistant Director',8],[26,'Deputy Director',9],[30,'Director of Emergency Communications',10]];
const PLAYER_TITLES = ['In Ausbildung','Public Safety Telecommunicator (PST)','Emergency Medical Dispatcher (EMD)','Emergency Fire Dispatcher (EFD)','Emergency Police Dispatcher (EPD)','Certified Training Officer (CTO)','Registered Public-Safety Leader (RPL)','Emergency Number Professional (ENP)','Certified Public-Safety Executive (CPE)','ENP und CPE','ENP und CPE, Behördenleitung'];
function fem(t){ return t; }
function stateNear(ll){ let best=null,bd=1e9; for(const c of CITIES){ const d=(c[1]-ll[0])**2*Math.cos(ll[1]*Math.PI/180)**2+(c[2]-ll[1])**2; if(d<bd){bd=d;best=c[3];} } return best||'NY'; }
