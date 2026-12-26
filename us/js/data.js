/* Dispatch USA – Spieldaten (Norvex Studios)
   Fahrzeug: [Kurz, Name, Org, Gruppe, Besatzung min, max, Preis $, ab Level, Voraussetzung, Pflicht-Lehrgang, Funkrufname, km/h]
   Voraussetzung: '' | 'ext:<Erweiterung>' | 'st:<Wachentyp>' | 'veh:<Fahrzeug an der Wache>' */
const VEHICLES = [
 // Fire Department
 ['Engine','Engine, Löschfahrzeug 1.500 gpm','fw','Suppression',3,4,60000,1,'','Driver/Operator','Engine',58],
 ['Rescue Engine','Rescue Engine mit Rettungsgerät','fw','Suppression',3,5,85000,3,'','Driver/Operator','Engine',58],
 ['Quint','Quint, Löschfahrzeug mit 75-ft-Leiter','fw','Suppression',3,5,140000,5,'','Driver/Operator','Quint',54],
 ['Water Tender','Water Tender, Tankwagen 3.000 gal','fw','Suppression',1,2,65000,2,'','Driver/Operator','Tender',50],
 ['Brush Truck','Brush Truck, Vegetationsbrände Type 6','fw','Suppression',2,4,40000,2,'','','Brush',58],
 ['Foam Unit','Foam Unit für Tanklager und Industrie','fw','Suppression',2,3,170000,12,'ext:HazMat Division','HazMat Technician','Foam',50],
 ['Ladder','Ladder Truck, 105-ft-Drehleiter','fw','Truck Company',3,5,150000,3,'','Driver/Operator','Ladder',54],
 ['Tower Ladder','Tower Ladder, 95-ft-Rettungskorb','fw','Truck Company',3,6,190000,7,'','Driver/Operator','Tower',52],
 ['Heavy Rescue','Heavy Rescue, schwere technische Rettung','fw','Special Operations',3,6,130000,4,'','Technical Rescue','Rescue',55],
 ['Squad','Squad Company, Lösch- und Rettungszug','fw','Special Operations',4,6,125000,6,'ext:Technical Rescue Team','Technical Rescue','Squad',56],
 ['USAR Truck','Urban Search and Rescue Truck','fw','Special Operations',4,8,240000,12,'ext:Technical Rescue Team','Technical Rescue','USAR',50],
 ['Dive Rescue Unit','Dive Rescue Unit, Tauchertrupp','fw','Special Operations',3,5,90000,7,'ext:Technical Rescue Team','Rescue Diver','Dive',56],
 ['HazMat Unit','HazMat Unit, Gefahrstoffzug','fw','Special Operations',4,6,220000,8,'ext:HazMat Division','HazMat Technician','HazMat',52],
 ['Decon Unit','Decontamination Unit','fw','Special Operations',2,5,150000,10,'ext:HazMat Division','HazMat Technician','Decon',50],
 ['Air & Light Unit','Air and Light Unit, Atemluft und Beleuchtung','fw','Support',1,3,80000,4,'','','Air',54],
 ['Rehab Unit','Rehab Unit, Versorgung der Einsatzkräfte','fw','Support',1,3,45000,5,'','','Rehab',54],
 ['Battalion Chief','Battalion Chief SUV','fw','Command',1,2,45000,2,'','Fire Officer II','Battalion',64],
 ['Deputy Chief','Deputy Chief SUV','fw','Command',1,2,55000,8,'','Chief Officer','Division',64],
 ['Safety Officer','Incident Safety Officer','fw','Command',1,2,42000,6,'','Fire Officer I','Safety',64],
 ['Mobile Command Post','Mobile Command Post','fw','Command',2,6,260000,9,'','Fire Officer II','Command',50],
 ['Fire Marshal','Fire Marshal, Brandursachenermittlung','fw','Command',1,2,45000,5,'','Fire Investigator','Marshal',62],
 ['ARFF Crash Tender','ARFF Crash Tender, Class 5','fw','ARFF',2,3,480000,14,'st:arff','ARFF','Crash',58],
 ['ARFF Rapid','ARFF Rapid Intervention Vehicle','fw','ARFF',2,3,170000,14,'st:arff','ARFF','Red',66],
 ['Fire Boat','Fire Boat','fw','Marine',3,6,520000,10,'st:marine','Marine Operations','Marine',45],
 // Wildland Fire
 ['Type 3 Engine','Type 3 Engine, Geländelöschfahrzeug','wf','Wildland',3,5,110000,3,'','Engine Boss','Wildland Engine',54],
 ['Type 6 Engine','Type 6 Engine, leichter Geländewagen','wf','Wildland',2,3,55000,3,'','','Wildland Engine',60],
 ['Hotshot Crew Buggy','Interagency Hotshot Crew','wf','Wildland',8,10,95000,6,'ext:Hotshot Crew','Hotshot','Hotshot',54],
 ['Dozer Transport','Dozer mit Tieflader','wf','Wildland',1,3,210000,8,'ext:Heavy Equipment','Dozer Operator','Dozer',46],
 ['Wildland Tender','Wildland Water Tender Type 2','wf','Wildland',1,2,90000,5,'','','Water Tender',48],
 ['Prevention Patrol','Fire Prevention Patrol','wf','Wildland',1,2,38000,3,'','','Patrol',62],
 ['Wildland Division Chief','Wildland Division Chief Pickup','wf','Wildland',1,2,48000,5,'','Incident Commander','Division',62],
 ['Fire Camp Support','Fire Camp Support Truck','wf','Wildland',2,3,85000,9,'','','Logistics',48],
 ['Helitack Helicopter','Helitack Hubschrauber mit Löschbehälter','wf','Helitack',3,5,1300000,11,'st:helitack','Pilot','Copter',190],
 // Emergency Medical Services
 ['BLS Ambulance','BLS Ambulance, Basic Life Support','rd','Ambulance',2,2,45000,1,'','','Ambulance',62],
 ['ALS Ambulance','ALS Ambulance, Medic Unit','rd','Ambulance',2,3,70000,1,'','Paramedic','Medic',62],
 ['Paramedic Fly Car','Paramedic Quick Response Vehicle','rd','Response',1,2,48000,2,'','Paramedic','Medic',70],
 ['EMS Supervisor','EMS Field Supervisor','rd','Response',1,2,52000,4,'','EMS Officer','EMS Supervisor',68],
 ['EMS Physician','EMS Physician Response Vehicle','rd','Response',1,2,75000,7,'ext:Medical Director','EMS Physician','Doc',68],
 ['Critical Care Transport','Critical Care Transport Unit','rd','Ambulance',3,4,180000,8,'ext:Critical Care Transport','Critical Care Paramedic','Critical Care',60],
 ['Bariatric Ambulance','Bariatric Ambulance','rd','Ambulance',2,4,120000,7,'ext:Bariatric Unit','','Bariatric',56],
 ['Neonatal Transport','Neonatal and Pediatric Transport','rd','Ambulance',3,4,190000,9,'ext:Critical Care Transport','Critical Care Paramedic','NICU',60],
 ['Transfer Ambulance','Interfacility Transfer Ambulance','rd','Ambulance',2,2,38000,1,'','','Transfer',58],
 ['Tactical EMS','Tactical EMS Unit','rd','Response',2,3,80000,9,'ext:Special Operations','Tactical Medic','Tac Medic',66],
 ['MCI Support Unit','Mass Casualty Incident Support Unit','rd','MCI',2,4,140000,8,'ext:Special Operations','EMS Officer','MCI',52],
 ['Ambulance Bus','Ambulance Bus (AMBUS), 20 Patienten','rd','MCI',3,5,260000,11,'ext:Special Operations','EMS Officer','AMBUS',48],
 ['Crisis Response Team','Behavioral Health Crisis Response Team','rd','Response',2,3,50000,3,'','','Crisis',60],
 ['Medical Helicopter','Medical Helicopter, HEMS','rd','Air Medical',3,4,1500000,12,'st:airmed','Pilot','LifeFlight',220],
 // City Police
 ['Patrol SUV','Police Patrol SUV','pol','Patrol',1,2,38000,1,'','','Unit',68],
 ['Patrol Sedan','Police Patrol Sedan','pol','Patrol',1,2,33000,1,'','','Unit',70],
 ['Patrol Sergeant','Patrol Sergeant SUV','pol','Patrol',1,2,44000,3,'','Sergeant School','Sergeant',68],
 ['Police Motorcycle','Police Motorcycle','pol','Traffic',1,1,24000,3,'','Motor Officer','Motor',78],
 ['Traffic Unit','Traffic Enforcement Unit','pol','Traffic',1,2,42000,3,'ext:Traffic Division','Crash Investigation','Traffic',70],
 ['Police K-9','Police K-9 Unit','pol','Patrol',1,1,48000,4,'ext:K-9 Unit','K-9 Handler','K-9',68],
 ['Detective Unit','Detective Unit, Zivilwagen','pol','Investigations',1,2,34000,4,'ext:Detective Bureau','Detective','Detective',70],
 ['Undercover Car','Undercover und Gang Unit','pol','Investigations',2,2,36000,5,'ext:Detective Bureau','Detective','Gang Unit',72],
 ['Crime Scene Unit','Crime Scene Investigation Van','pol','Investigations',2,3,75000,6,'ext:Detective Bureau','Crime Scene','CSU',60],
 ['Prisoner Transport Van','Prisoner Transport Van','pol','Patrol',2,2,50000,4,'ext:Holding Cells','','Transport',56],
 ['Mounted Unit','Mounted Unit mit Pferdetransporter','pol','Patrol',2,4,95000,8,'ext:Mounted Unit','Mounted','Mounted',48],
 ['Mobile Field Force','Mobile Field Force, Großlagen','pol','Special Operations',6,10,90000,7,'','','Field Force',54],
 ['Police Command Post','Police Mobile Command Center','pol','Special Operations',2,6,240000,9,'','Command College','Command',50],
 ['Drone Unit','Police Drone Unit (UAS)','pol','Special Operations',1,2,60000,6,'','Drone Pilot','Drone',64],
 ['Police Dive Team','Police Dive Team','pol','Special Operations',3,5,85000,8,'','Rescue Diver','Dive',56],
 ['SWAT Armored Vehicle','SWAT Armored Rescue Vehicle','pol','SWAT',4,8,320000,10,'st:swat','SWAT','SWAT',52],
 ['SWAT Van','SWAT Equipment Van','pol','SWAT',4,8,110000,9,'st:swat','SWAT','SWAT',58],
 ['Negotiator Unit','Crisis Negotiation Team','pol','SWAT',2,4,95000,9,'st:swat','Crisis Negotiator','CNT',60],
 ['Bomb Squad Truck','Bomb Squad Response Truck','pol','Bomb Squad',2,4,280000,11,'st:bomb','Bomb Technician','Bomb Squad',52],
 ['Bomb Containment','Bomb Total Containment Vessel','pol','Bomb Squad',2,3,340000,13,'st:bomb','Bomb Technician','Bomb Squad',44],
 ['Police Helicopter','Police Helicopter','pol','Air Support',2,3,1400000,12,'st:airsup','Pilot','Air',200],
 ['Police Boat','Police Harbor Patrol Boat','pol','Harbor',2,4,210000,8,'st:harbor','Marine Operations','Harbor',50],
 // Sheriff
 ['Deputy SUV','Sheriff Deputy SUV','so','Patrol',1,2,38000,1,'','','Deputy',68],
 ['Deputy Sedan','Sheriff Deputy Sedan','so','Patrol',1,2,33000,1,'','','Deputy',70],
 ['Deputy Pickup','Sheriff Deputy Pickup 4x4','so','Patrol',1,2,42000,2,'','','Deputy',64],
 ['Sheriff Sergeant','Sheriff Patrol Sergeant','so','Patrol',1,2,45000,4,'','Sergeant School','Sheriff Sergeant',68],
 ['Sheriff K-9','Sheriff K-9 Unit','so','Patrol',1,1,48000,5,'ext:K-9 Unit','K-9 Handler','Sheriff K-9',68],
 ['Sheriff Detective','Sheriff Detective, Zivilwagen','so','Investigations',1,2,35000,5,'ext:Criminal Investigations','Detective','Sheriff Detective',70],
 ['Warrant Team','Warrant and Fugitive Team','so','Investigations',2,4,55000,6,'ext:Criminal Investigations','','Warrant',66],
 ['Civil Process Unit','Civil Process Unit, Zustellungen und Räumungen','so','Court',1,2,34000,3,'','','Civil',64],
 ['Jail Transport','Jail Transport Van','so','Court',2,3,60000,4,'ext:County Jail','','Jail Transport',54],
 ['Jail Bus','Jail Transport Bus','so','Court',2,4,130000,9,'ext:County Jail','','Jail Bus',48],
 ['Sheriff SERT','Sheriff Special Response Team','so','Special Operations',4,8,290000,11,'ext:Special Response Team','SWAT','SRT',52],
 ['Sheriff Posse','Sheriff Mounted Posse','so','Special Operations',2,4,85000,8,'','Mounted','Posse',48],
 ['Sheriff Command Post','Sheriff Mobile Command Post','so','Special Operations',2,6,230000,9,'','Command College','Sheriff Command',50],
 ['Sheriff Boat','Sheriff Marine Patrol Boat','so','Marine',2,4,160000,8,'st:somarine','Marine Operations','Sheriff Marine',50],
 ['Sheriff Helicopter','Sheriff Aviation Helicopter','so','Aviation',2,3,1400000,13,'st:soair','Pilot','Sheriff Air',200],
 // State Police / Highway Patrol
 ['Trooper Sedan','State Trooper Pursuit Sedan','hp','Highway',1,2,36000,2,'','','Trooper',78],
 ['Trooper SUV','State Trooper SUV','hp','Highway',1,2,40000,2,'','','Trooper',74],
 ['Unmarked Trooper','Unmarked State Trooper','hp','Highway',1,1,38000,4,'','','Trooper',80],
 ['Trooper Motorcycle','State Trooper Motorcycle','hp','Highway',1,1,26000,4,'','Motor Officer','Trooper Motor',80],
 ['Trooper Sergeant','State Police Sergeant','hp','Highway',1,2,46000,5,'','Sergeant School','Trooper Sergeant',74],
 ['Trooper K-9','State Police K-9 Unit','hp','Highway',1,1,50000,6,'ext:K-9 Unit','K-9 Handler','Trooper K-9',74],
 ['Crash Reconstruction','Crash Reconstruction Unit','hp','Highway',2,3,85000,6,'ext:Crash Reconstruction','Crash Investigation','Recon',64],
 ['Commercial Enforcement','Commercial Vehicle Enforcement','hp','Highway',1,2,55000,5,'ext:Commercial Vehicle Enforcement','','CVE',66],
 ['DUI Mobile Unit','DUI Mobile Testing Unit','hp','Highway',2,4,110000,7,'ext:Crash Reconstruction','','DUI',52],
 ['State Tactical Team','State Police Tactical Team','hp','Tactical',4,8,300000,12,'ext:Tactical Team','SWAT','State Tac',54],
 ['State Police Helicopter','State Police Helicopter','hp','Aviation',2,3,1500000,13,'st:hpair','Pilot','Trooper Air',210],
 // Federal agencies
 ['FBI Special Agent','FBI Special Agents','fed','FBI',2,2,48000,8,'st:fbi','','FBI',70],
 ['FBI Evidence Response','FBI Evidence Response Team','fed','FBI',3,5,120000,9,'st:fbi','Evidence Response','FBI ERT',58],
 ['FBI SWAT','FBI SWAT Team','fed','FBI',4,8,330000,12,'st:fbi','Federal Tactical','FBI SWAT',54],
 ['FBI Command Post','FBI Mobile Command Post','fed','FBI',2,6,280000,12,'st:fbi','Supervisory Agent','FBI Command',50],
 ['DEA Agents','DEA Special Agents','fed','DEA',2,4,52000,9,'st:dea','','DEA',70],
 ['DEA Lab Team','DEA Clandestine Laboratory Team','fed','DEA',3,5,160000,11,'st:dea','Federal HazMat','DEA Lab',54],
 ['ATF Agents','ATF Special Agents','fed','ATF',2,4,52000,9,'st:atf','','ATF',70],
 ['ATF Response Team','ATF National Response Team','fed','ATF',3,6,190000,12,'st:atf','Evidence Response','ATF NRT',52],
 ['U.S. Marshals','Deputy U.S. Marshals','fed','U.S. Marshals',2,2,50000,8,'st:usms','','Marshal',70],
 ['Marshals Transport','U.S. Marshals Prisoner Transport','fed','U.S. Marshals',2,3,70000,9,'st:usms','','Marshal Transport',56],
 ['Fugitive Task Force','U.S. Marshals Fugitive Task Force','fed','U.S. Marshals',4,6,95000,10,'st:usms','Federal Tactical','Task Force',66],
 ['Secret Service','U.S. Secret Service Agents','fed','Secret Service',2,4,85000,10,'st:usss','','Secret Service',72],
 ['Secret Service CAT','Secret Service Counter Assault Team','fed','Secret Service',4,6,210000,14,'st:usss','Federal Tactical','Counter Assault',66],
 ['HSI Agents','Homeland Security Investigations','fed','Homeland Security',2,4,52000,9,'st:cbp','','HSI',70],
 ['Border Patrol SUV','U.S. Border Patrol SUV','fed','Homeland Security',1,2,42000,8,'st:cbp','','Border Patrol',68],
 ['CBP Helicopter','CBP Air and Marine Helicopter','fed','CBP Air',2,4,1600000,14,'st:cbp','Pilot','Omaha',220],
 // U.S. Coast Guard
 ['Response Boat','Response Boat Small (RB-S)','cg','Boats',3,4,180000,6,'st:cgsta','Coxswain','Coast Guard',62],
 ['Motor Lifeboat','47-Foot Motor Lifeboat','cg','Boats',4,5,420000,9,'st:cgsta','Coxswain','Motor Lifeboat',46],
 ['Coast Guard Cutter','Coast Guard Patrol Cutter','cg','Boats',6,12,1900000,14,'st:cgsta','Coxswain','Cutter',42],
 ['Coast Guard Truck','Coast Guard Shore Unit','cg','Shore',2,4,45000,6,'st:cgsta','','Sector',60],
 ['Coast Guard Pollution Unit','Marine Environmental Response Unit','cg','Shore',2,4,95000,9,'st:cgsta','Pollution Responder','Pollution',52],
 ['Coast Guard Helicopter','Coast Guard Rescue Helicopter','cg','Air Station',4,4,2200000,12,'st:cgair','Pilot','Coast Guard Rescue',250],
 // Park Rangers und Game Wardens
 ['Park Ranger SUV','Park Ranger SUV','pr','Rangers',1,2,40000,3,'','','Ranger',62],
 ['Park Ranger Pickup','Park Ranger Pickup','pr','Rangers',1,2,40000,3,'','','Ranger',60],
 ['Ranger Rescue Unit','Ranger Technical Rescue Unit','pr','Rangers',2,4,75000,6,'ext:Ranger Rescue','Wilderness Rescue','Ranger Rescue',56],
 ['Game Warden','Game Warden Patrol Truck','pr','Wardens',1,2,44000,3,'','','Warden',62],
 ['Warden K-9','Game Warden K-9 Unit','pr','Wardens',1,1,52000,6,'ext:Warden K-9','K-9 Handler','Warden K-9',62],
 ['Warden Boat','Game Warden Patrol Boat','pr','Warden Marine',2,3,120000,7,'ext:Boat Patrol','Marine Operations','Warden Marine',50],
 // Search and Rescue
 ['SAR Team','Search and Rescue Ground Team','sar','Ground',4,8,55000,4,'','','SAR',58],
 ['SAR K-9 Team','Search and Rescue K-9 Team','sar','Ground',2,4,52000,5,'ext:K-9 Search Team','K-9 Handler','SAR K-9',60],
 ['Mountain Rescue','Mountain Rescue Team','sar','Ground',3,6,80000,6,'ext:Mountain Rescue','Wilderness Rescue','Mountain Rescue',56],
 ['Swiftwater Team','Swiftwater Rescue Team mit Boot','sar','Ground',3,6,75000,6,'ext:Swiftwater Team','Swiftwater Rescue','Swiftwater',54],
 ['SAR Command','SAR Command Vehicle','sar','Ground',2,4,110000,6,'','Incident Commander','SAR Command',54],
 ['SAR Helicopter','Search and Rescue Helicopter','sar','SAR Air',3,4,1500000,13,'ext:Air Rescue','Pilot','Rescue Air',210],
 // Medical Examiner / Coroner
 ['ME Investigator','Medicolegal Death Investigator','me','Investigations',1,2,36000,4,'','','ME',60],
 ['ME Transport Van','Medical Examiner Transport Van','me','Investigations',2,2,48000,4,'','','ME Transport',54],
 ['Mass Fatality Unit','Mass Fatality Response Unit','me','Investigations',2,4,180000,11,'ext:Mass Fatality Team','Forensic Specialist','DMORT',48],
 // Animal Control
 ['Animal Control','Animal Control Truck','ac','Field',1,2,34000,2,'','','Animal Control',56],
 ['Animal Rescue Unit','Animal Rescue Unit mit Anhänger','ac','Field',2,3,60000,5,'ext:Large Animal Rescue','Large Animal Rescue','Animal Rescue',50],
 // Department of Transportation und Abschleppdienst
 ['Tow Truck','Tow Truck, Abschleppwagen','dot','Towing',1,1,42000,2,'','','Tow',54],
 ['Heavy Wrecker','Heavy Duty Wrecker, 50 tons','dot','Towing',1,2,230000,7,'ext:Heavy Recovery','Heavy Recovery','Heavy Wrecker',48],
 ['Safety Service Patrol','DOT Safety Service Patrol','dot','Roadway',1,2,45000,3,'','','Safety Patrol',64],
 ['Traffic Control Truck','DOT Traffic Control Truck, Sperrung','dot','Roadway',2,3,55000,3,'','','DOT',54],
 ['Road Crew Truck','DOT Road Crew Dump Truck','dot','Roadway',2,4,85000,4,'','','Road Crew',48],
 ['Snowplow','DOT Snowplow','dot','Roadway',1,2,120000,5,'ext:Winter Operations','','Plow',46],
 // Versorger
 ['Electric Troubleshooter','Electric Utility Troubleshooter','ut','Electric',1,2,45000,3,'','Lineworker','Power',58],
 ['Bucket Truck','Electric Line Crew mit Hubsteiger','ut','Electric',2,4,140000,5,'','Lineworker','Line Crew',50],
 ['Gas Emergency Unit','Gas Company Emergency Unit','ut','Gas',1,2,52000,3,'','Gas Technician','Gas',58],
 ['Water Department','Water Department Service Truck','ut','Water',2,3,55000,3,'','','Water',52],
 ['Telecom Unit','Telecom Repair Unit','ut','Electric',1,2,42000,5,'','','Telecom',54],
 // Emergency Management
 ['Emergency Manager','Emergency Management Duty Officer','em','Operations',1,2,46000,5,'','','Emergency Management',62],
 ['Mobile EOC','Mobile Emergency Operations Center','em','Operations',3,6,320000,11,'ext:Mobile EOC','Emergency Manager','EOC',48],
 ['Shelter Support','Disaster Relief und Shelter Unit','em','Relief',2,4,75000,5,'','','Relief',52],
 ['Generator Unit','Emergency Power and Light Unit','em','Relief',1,3,95000,7,'','','Power Unit',48],
 ['Damage Assessment','Damage Assessment Team','em','Operations',2,3,48000,6,'','','Assessment',58],
 // National Guard
 ['Guard Tactical Truck','National Guard LMTV, hochwassertauglich','ng','Ground',2,12,150000,10,'','','Guard',46],
 ['Guard Military Police','National Guard Military Police','ng','Ground',3,4,90000,11,'ext:Military Police','Military Police','Guard MP',54],
 ['Guard Engineers','National Guard Engineers mit Radlader','ng','Ground',2,6,260000,12,'ext:Engineer Company','Combat Engineer','Guard Engineer',42],
 ['Civil Support Team','WMD Civil Support Team','ng','Ground',4,6,380000,14,'ext:Civil Support Team','Federal HazMat','CST',50],
 ['Guard Helicopter','National Guard Black Hawk','ng','Aviation',4,4,2600000,14,'st:ngair','Pilot','Guard Air',270]
];

/* Wachentypen, wie in der deutschen Ausgabe aufgebaut */
const STATION_TYPES = {
 fs:{org:'fw',name:'Fire Station (Career)',price:350000,max:8,slots:2,staff:12,delay:0,ext:[['HazMat Division',220000],['Technical Rescue Team',180000]],desc:'Hauptamtliche Feuerwache, Tag und Nacht besetzt'},
 vfd:{org:'fw',name:'Volunteer Fire Department',price:100000,max:5,slots:1,staff:10,delay:75,ext:[['HazMat Division',220000],['Technical Rescue Team',180000]],desc:'Günstig, aber die Freiwilligen müssen erst zur Wache kommen'},
 arff:{org:'fw',name:'Airport Fire Station (ARFF)',price:1200000,max:4,slots:2,staff:12,delay:0,ext:[],desc:'Crash Tender für den Flughafen',lvl:14},
 marine:{org:'fw',name:'Marine Fire Station',price:700000,max:3,slots:1,staff:8,delay:0,ext:[],desc:'Fire Boats am Wasser',lvl:10},
 wfs:{org:'wf',name:'Wildland Fire Station',price:220000,max:6,slots:2,staff:12,delay:0,ext:[['Hotshot Crew',160000],['Heavy Equipment',200000]],desc:'Waldbrandbekämpfung: Type 3 und Type 6 Engines, Dozer, Hotshots',lvl:3,wide:9},
 helitack:{org:'wf',name:'Helitack Base',price:1800000,max:2,slots:1,staff:8,delay:0,ext:[],desc:'Löschhubschrauber',lvl:11,wide:9},
 ems:{org:'rd',name:'EMS Station',price:150000,max:6,slots:1,staff:6,delay:0,ext:[['Medical Director',100000],['Critical Care Transport',200000],['Bariatric Unit',150000],['Special Operations',180000]],desc:'BLS und ALS Ambulances'},
 airmed:{org:'rd',name:'Air Medical Base',price:2000000,max:2,slots:1,staff:8,delay:0,ext:[],desc:'Medical Helicopter',lvl:12},
 pd:{org:'pol',name:'Police Precinct',price:180000,max:7,slots:2,staff:9,delay:0,ext:[['Traffic Division',80000],['K-9 Unit',90000],['Detective Bureau',150000],['Holding Cells',120000],['Mounted Unit',180000]],desc:'City Police: Patrol, Traffic, K-9, Detectives'},
 swat:{org:'pol',name:'SWAT Headquarters',price:1200000,max:3,slots:2,staff:14,delay:0,ext:[],desc:'SWAT und Crisis Negotiators',lvl:9},
 bomb:{org:'pol',name:'Bomb Squad Facility',price:900000,max:2,slots:2,staff:8,delay:0,ext:[],desc:'Entschärfung und Containment',lvl:11},
 airsup:{org:'pol',name:'Police Air Support Division',price:1800000,max:2,slots:1,staff:6,delay:0,ext:[],desc:'Police Helicopter',lvl:12},
 harbor:{org:'pol',name:'Police Harbor Unit',price:500000,max:3,slots:1,staff:6,delay:0,ext:[],desc:'Patrouillenboote am Wasser',lvl:8},
 sheriff:{org:'so',name:"Sheriff's Office",price:200000,max:7,slots:2,staff:9,delay:0,ext:[['K-9 Unit',90000],['Criminal Investigations',150000],['County Jail',250000],['Special Response Team',350000]],desc:'County Sheriff: Streife im Umland, Gericht und Jail',wide:7},
 somarine:{org:'so',name:'Sheriff Marine Unit',price:450000,max:2,slots:1,staff:6,delay:0,ext:[],desc:'Boote auf Seen und Flüssen',lvl:8},
 soair:{org:'so',name:'Sheriff Aviation Unit',price:1800000,max:2,slots:1,staff:6,delay:0,ext:[],desc:'Sheriff Helicopter',lvl:13},
 barracks:{org:'hp',name:'State Police Post',price:260000,max:6,slots:2,staff:9,delay:0,ext:[['K-9 Unit',90000],['Crash Reconstruction',140000],['Commercial Vehicle Enforcement',120000],['Tactical Team',400000]],desc:'State Troopers für Interstates und Highways',lvl:2,wide:9},
 hpair:{org:'hp',name:'State Police Aviation',price:1900000,max:2,slots:1,staff:6,delay:0,ext:[],desc:'State Police Helicopter',lvl:13},
 fbi:{org:'fed',name:'FBI Field Office',price:900000,max:4,slots:2,staff:14,delay:0,ext:[],desc:'Special Agents, Evidence Response, SWAT',lvl:8},
 dea:{org:'fed',name:'DEA Division Office',price:700000,max:3,slots:2,staff:10,delay:0,ext:[],desc:'Drogenermittlung',lvl:9},
 atf:{org:'fed',name:'ATF Field Division',price:700000,max:3,slots:2,staff:10,delay:0,ext:[],desc:'Waffen, Sprengstoff und Brandstiftung',lvl:9},
 usms:{org:'fed',name:'U.S. Marshals District Office',price:650000,max:3,slots:2,staff:10,delay:0,ext:[],desc:'Flüchtige, Bundesgericht und Gefangenentransport',lvl:8},
 usss:{org:'fed',name:'Secret Service Field Office',price:850000,max:3,slots:2,staff:10,delay:0,ext:[],desc:'Personenschutz und Finanzkriminalität',lvl:10},
 cbp:{org:'fed',name:'Border Patrol Station (CBP)',price:750000,max:4,slots:2,staff:12,delay:0,ext:[],desc:'Border Patrol, HSI und CBP Air',lvl:8,wide:9},
 cgsta:{org:'cg',name:'Coast Guard Station',price:600000,max:4,slots:2,staff:12,delay:0,ext:[],desc:'Rettungsboote, Cutter und Landtrupps',lvl:6},
 cgair:{org:'cg',name:'Coast Guard Air Station',price:2400000,max:2,slots:1,staff:8,delay:0,ext:[],desc:'Rescue Helicopter',lvl:12},
 ranger:{org:'pr',name:'Ranger Station',price:160000,max:5,slots:2,staff:7,delay:0,ext:[['Ranger Rescue',90000],['Warden K-9',80000],['Boat Patrol',120000]],desc:'Park Rangers und Game Wardens',lvl:3,wide:9},
 sarbase:{org:'sar',name:'Search and Rescue Base',price:140000,max:5,slots:2,staff:12,delay:60,ext:[['K-9 Search Team',70000],['Mountain Rescue',110000],['Swiftwater Team',90000],['Air Rescue',1200000]],desc:'Freiwillige Suchtrupps, brauchen etwas Zeit bis zum Ausrücken',lvl:4,wide:9},
 meo:{org:'me',name:'Medical Examiner Office',price:300000,max:4,slots:2,staff:5,delay:0,ext:[['Mass Fatality Team',250000]],desc:'Todesermittlung und Überführung',lvl:4},
 shelter:{org:'ac',name:'Animal Control Shelter',price:110000,max:4,slots:2,staff:4,delay:0,ext:[['Large Animal Rescue',60000]],desc:'Tiernotfälle und entlaufene Tiere',lvl:2},
 dotyard:{org:'dot',name:'DOT Maintenance Yard',price:150000,max:6,slots:2,staff:6,delay:0,ext:[['Heavy Recovery',180000],['Winter Operations',120000]],desc:'Straßensperrung, Abschleppen, Räumdienst',lvl:2},
 utility:{org:'ut',name:'Utility Service Center',price:170000,max:5,slots:2,staff:6,delay:0,ext:[],desc:'Strom, Gas, Wasser und Telekom',lvl:3},
 eoc:{org:'em',name:'Emergency Operations Center',price:350000,max:4,slots:2,staff:7,delay:0,ext:[['Mobile EOC',250000]],desc:'Emergency Management und Katastrophenhilfe',lvl:5},
 armory:{org:'ng',name:'National Guard Armory',price:1100000,max:4,slots:2,staff:18,delay:60,ext:[['Military Police',200000],['Engineer Company',350000],['Civil Support Team',450000]],desc:'Hilfe bei Katastrophen, Anlaufzeit nötig',lvl:10,wide:9},
 ngair:{org:'ng',name:'Army Aviation Support Facility',price:2600000,max:2,slots:1,staff:8,delay:0,ext:[],desc:'Black Hawk',lvl:14,wide:9},
 kh:{org:'rd',name:'Hospital',price:3000000,max:5,slots:0,staff:0,delay:0,ext:[['Emergency Medicine',0],['General Surgery',0],['Trauma Center',900000],['Cardiac / STEMI Center',500000],['Stroke Center',500000],['Pediatrics',450000],['Labor & Delivery',350000],['Burn Center',900000],['Intensive Care (ICU)',600000],['Behavioral Health',400000]],desc:'Eigenes Krankenhaus: Patienten bringen Bonus',lvl:6},
 sfw:{org:'fw',name:'Fire Academy',price:500000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für Fire und Wildland, je Stufe ein Lehrsaal',lvl:3},
 srd:{org:'rd',name:'EMS Training Center',price:500000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für EMS, SAR und Medical Examiner',lvl:3},
 spol:{org:'pol',name:'Police Academy (POST)',price:500000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für Police, Sheriff, State Police und Rangers',lvl:3},
 sfed:{org:'fed',name:'Federal Law Enforcement Training Center',price:800000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für Bundesbehörden, Coast Guard und National Guard',lvl:8},
 sgen:{org:'em',name:'Public Works Training Center',price:400000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für DOT, Versorger, Animal Control und Emergency Management',lvl:3}
};
const HOSTS = {fw:['fs','vfd','arff','marine'],wf:['wfs','helitack'],rd:['ems','airmed'],pol:['pd','swat','bomb','airsup','harbor'],so:['sheriff','somarine','soair'],hp:['barracks','hpair'],
 fed:['fbi','dea','atf','usms','usss','cbp'],cg:['cgsta','cgair'],pr:['ranger'],sar:['sarbase'],me:['meo'],ac:['shelter'],dot:['dotyard'],ut:['utility'],em:['eoc'],ng:['armory','ngair']};
const GROUP_HOST = {'ARFF':['arff'],'Marine':['marine','somarine'],'Helitack':['helitack'],'Air Medical':['airmed'],'SWAT':['swat'],'Bomb Squad':['bomb'],'Air Support':['airsup'],'Harbor':['harbor'],
 'Aviation':['soair','hpair','ngair'],'FBI':['fbi'],'DEA':['dea'],'ATF':['atf'],'U.S. Marshals':['usms'],'Secret Service':['usss'],'Homeland Security':['cbp'],'CBP Air':['cbp'],'Boats':['cgsta'],'Shore':['cgsta'],'Air Station':['cgair']};

/* Super-Wachen: nur im Sandkasten, enthalten alles ihres Bereichs */
for(const [org,name] of [['fw','Super Fire Department'],['wf','Super Wildland Base'],['rd','Super EMS'],['pol','Super Police Department'],['so',"Super Sheriff's Office"],['hp','Super State Police'],['fed','Super Federal Building'],['cg','Super Coast Guard Base'],['pr','Super Ranger Station'],
  ['sar','Super SAR Base'],['me','Super Medical Examiner'],['ac','Super Animal Control'],['dot','Super DOT Yard'],['ut','Super Utility Center'],['em','Super EOC'],['ng','Super National Guard Base']]){
 const ext=[...new Set(Object.values(STATION_TYPES).filter(t=>t.org===org&&t.slots).flatMap(t=>t.ext.map(e=>e[0])))].map(n=>[n,0]);
 STATION_TYPES['super'+org]={org,name,price:0,max:1,slots:150,staff:600,delay:0,ext,desc:'Nur im Sandkasten: alle Fahrzeuge, alle Erweiterungen, voll ausgebildetes Personal',sandbox:true};
 HOSTS[org].push('super'+org);
}

/* Lehrgänge: Name, Org, Dauer (Spielminuten), Kosten, Voraussetzung, weitere Orgs */
const LAW_ = ['pol','so','hp','pr'];
const COURSES = [
 ['Firefighter I & II','fw',0,0,''],['Wildland Red Card','wf',0,0,''],['EMT','rd',0,0,''],['Police Academy','pol',0,0,''],["Deputy Academy",'so',0,0,''],['Trooper Academy','hp',0,0,''],['Federal Agent Training','fed',0,0,''],
 ['Boot Camp Cape May','cg',0,0,''],['Ranger Academy','pr',0,0,''],['SAR Technician','sar',0,0,''],['Death Investigation','me',0,0,''],['Animal Control Officer','ac',0,0,''],['Roadway Worker','dot',0,0,''],['Utility Worker','ut',0,0,''],['Emergency Management Basic','em',0,0,''],['Basic Combat Training','ng',0,0,''],
 ['Driver/Operator','fw',60,900,''],['Fire Officer I','fw',120,2200,'Driver/Operator'],['Fire Officer II','fw',160,3600,'Fire Officer I'],['Chief Officer','fw',240,6500,'Fire Officer II'],['HazMat Technician','fw',150,3800,''],['Technical Rescue','fw',150,3600,''],['ARFF','fw',140,3800,'Driver/Operator'],['Fire Investigator','fw',140,3200,''],
 ['Rescue Diver','fw',150,3400,'',['fw','pol']],['Marine Operations','fw',110,2600,'',['fw','pol','so','pr']],
 ['Engine Boss','wf',90,1600,''],['Hotshot','wf',140,2600,''],['Dozer Operator','wf',120,2400,''],['Incident Commander','wf',200,4800,'',['wf','sar']],
 ['Paramedic','rd',240,5200,''],['Critical Care Paramedic','rd',180,4600,'Paramedic'],['Tactical Medic','rd',140,3400,'Paramedic'],['EMS Officer','rd',120,2600,'Paramedic'],['EMS Physician','rd',420,16000,'Paramedic'],
 ['Motor Officer','pol',80,1400,'',['pol','hp']],['K-9 Handler','pol',140,2800,'',['pol','so','hp','pr','sar']],['Crash Investigation','pol',110,2200,'',['pol','hp']],['Detective','pol',160,3400,'',['pol','so']],['Crime Scene','pol',160,3600,''],['Drone Pilot','pol',60,1200,''],
 ['Mounted','pol',120,2400,'',['pol','so']],['Sergeant School','pol',150,3200,'',LAW_],['Command College','pol',220,6000,'Sergeant School',LAW_],['SWAT','pol',240,6500,'',['pol','so','hp']],['Crisis Negotiator','pol',140,3200,''],['Bomb Technician','pol',300,9000,''],
 ['Evidence Response','fed',160,4200,''],['Federal Tactical','fed',240,7000,''],['Federal HazMat','fed',180,5200,'',['fed','ng']],['Supervisory Agent','fed',220,6500,''],
 ['Coxswain','cg',140,3200,''],['Pollution Responder','cg',120,2600,''],['Petty Officer School','cg',160,2800,''],['Chief Petty Officer Academy','cg',220,5200,'Petty Officer School'],
 ['Wilderness Rescue','pr',120,2400,'',['pr','sar']],['Swiftwater Rescue','sar',110,2200,''],['SAR Team Leader','sar',150,2800,''],
 ['Forensic Specialist','me',180,4200,''],['Large Animal Rescue','ac',90,1600,''],['Animal Control Supervisor','ac',120,2000,''],
 ['Heavy Recovery','dot',120,2600,''],['Crew Leader','dot',110,1800,'',['dot','ut']],['Lineworker','ut',180,3800,''],['Gas Technician','ut',120,2400,''],['Emergency Manager','em',200,4600,''],
 ['Military Police','ng',140,2800,''],['Combat Engineer','ng',140,2800,''],['NCO Academy','ng',180,3600,''],['Senior Leader Course','ng',220,5200,'NCO Academy'],
 ['Pilot','rd',480,24000,'',['rd','wf','pol','so','hp','fed','cg','sar','ng']]
];
const BASE_COURSE = {fw:'Firefighter I & II',wf:'Wildland Red Card',rd:'EMT',pol:'Police Academy',so:'Deputy Academy',hp:'Trooper Academy',fed:'Federal Agent Training',cg:'Boot Camp Cape May',pr:'Ranger Academy',sar:'SAR Technician',me:'Death Investigation',ac:'Animal Control Officer',dot:'Roadway Worker',ut:'Utility Worker',em:'Emergency Management Basic',ng:'Basic Combat Training'};
/* Monatsgehalt im Spiel. SAR und National Guard sind Freiwillige bzw. Teilzeit */
const SALARY = {fw:4200,wf:3400,rd:3500,pol:4500,so:4300,hp:4800,fed:6200,cg:3300,pr:3900,sar:400,me:4300,ac:3000,dot:3200,ut:4900,em:4400,ng:900};

/* Ausbaumodule je Org: Name, Preis */
const LAWMOD_ = [['Body-Worn Cameras',4000],['Taser 10',6000],['License Plate Reader',14000],['Stop Sticks',2500],['Naloxone Kit',1500],['Patrol Rifle und Ballistic Shield',9000]];
const MODULES = {
 fw:[['Thermal Imaging Camera',12000],['Hydraulic Rescue Tools',60000],['Additional SCBA (4)',30000],['PPV Fan',8000],['Deck Gun',18000],['Light Tower',9000],['Opticom Preemption',11000]],
 wf:[['Drip Torches',2000],['Portable Pump Mark 3',9000],['Chainsaw Kit',5000],['Fire Shelters',7000],['Drone Mapping',14000]],
 rd:[['LUCAS Chest Compression',18000],['Video Laryngoscope',7000],['Power Stretcher',16000],['Transport Ventilator',18000],['Pediatric Kit',6000],['Whole Blood Program',22000]],
 pol:LAWMOD_, so:LAWMOD_, hp:LAWMOD_, fed:[['Level IV Body Armor',9000],['Encrypted Radio',7000],['Surveillance Kit',18000]],
 cg:[['FLIR Night Vision',24000],['Dewatering Pump',8000],['Survival Suits',6000]], pr:[['Night Vision',12000],['Tranquilizer Kit',5000],['AED',2500]],
 sar:[['Rope Rescue Kit',8000],['GPS Tracking',6000],['Thermal Drone',15000]], me:[['Portable X-Ray',22000],['Evidence Kit',4000]], ac:[['Catch Pole Kit',900],['Tranquilizer Kit',5000]],
 dot:[['Arrow Board',7000],['Rotator Winch',26000],['Absorbent Kit',2500]], ut:[['Leak Detector',6000],['Portable Generator',14000]], em:[['Satellite Uplink',18000],['Weather Station',5000]], ng:[['SINCGARS Radio',9000],['Water Purification',28000]]
};
const CALL_PREFIX = {};

/* Startstädte (Koordinaten Stadtmitte) */
const CITIES = [
 ['New York City',-73.9857,40.7484,'NY'],['Los Angeles',-118.2437,34.0522,'CA'],['Chicago',-87.6298,41.8781,'IL'],['Houston',-95.3698,29.7604,'TX'],['Phoenix',-112.074,33.4484,'AZ'],['Philadelphia',-75.1652,39.9526,'PA'],['San Antonio',-98.4936,29.4241,'TX'],['San Diego',-117.1611,32.7157,'CA'],['Dallas',-96.797,32.7767,'TX'],['Austin',-97.7431,30.2672,'TX'],
 ['Jacksonville',-81.6557,30.3322,'FL'],['Fort Worth',-97.3308,32.7555,'TX'],['San Jose',-121.8863,37.3382,'CA'],['Columbus',-82.9988,39.9612,'OH'],['Charlotte',-80.8431,35.2271,'NC'],['Indianapolis',-86.1581,39.7684,'IN'],['San Francisco',-122.4194,37.7749,'CA'],['Seattle',-122.3321,47.6062,'WA'],['Denver',-104.9903,39.7392,'CO'],['Washington, D.C.',-77.0369,38.9072,'DC'],
 ['Nashville',-86.7816,36.1627,'TN'],['Oklahoma City',-97.5164,35.4676,'OK'],['El Paso',-106.485,31.7619,'TX'],['Boston',-71.0589,42.3601,'MA'],['Portland',-122.6784,45.5152,'OR'],['Las Vegas',-115.1398,36.1699,'NV'],['Detroit',-83.0458,42.3314,'MI'],['Memphis',-90.049,35.1495,'TN'],['Louisville',-85.7585,38.2527,'KY'],['Baltimore',-76.6122,39.2904,'MD'],
 ['Milwaukee',-87.9065,43.0389,'WI'],['Albuquerque',-106.6504,35.0844,'NM'],['Tucson',-110.9747,32.2226,'AZ'],['Fresno',-119.7871,36.7378,'CA'],['Sacramento',-121.4944,38.5816,'CA'],['Kansas City',-94.5786,39.0997,'MO'],['Atlanta',-84.388,33.749,'GA'],['Omaha',-95.9345,41.2565,'NE'],['Colorado Springs',-104.8214,38.8339,'CO'],['Raleigh',-78.6382,35.7796,'NC'],
 ['Miami',-80.1918,25.7617,'FL'],['Virginia Beach',-75.978,36.8529,'VA'],['Oakland',-122.2711,37.8044,'CA'],['Minneapolis',-93.265,44.9778,'MN'],['Tulsa',-95.9928,36.154,'OK'],['Tampa',-82.4572,27.9506,'FL'],['New Orleans',-90.0715,29.9511,'LA'],['Wichita',-97.3301,37.6872,'KS'],['Cleveland',-81.6944,41.4993,'OH'],['Honolulu',-157.8583,21.3069,'HI'],
 ['Orlando',-81.3792,28.5383,'FL'],['St. Louis',-90.1994,38.627,'MO'],['Pittsburgh',-79.9959,40.4406,'PA'],['Cincinnati',-84.512,39.1031,'OH'],['Anchorage',-149.9003,61.2181,'AK'],['Newark',-74.1724,40.7357,'NJ'],['Salt Lake City',-111.891,40.7608,'UT'],['Boise',-116.2023,43.615,'ID'],['Buffalo',-78.8784,42.8864,'NY'],['Richmond',-77.436,37.5407,'VA'],
 ['Spokane',-117.426,47.6588,'WA'],['Des Moines',-93.625,41.5868,'IA'],['Birmingham',-86.8104,33.5186,'AL'],['Rochester',-77.6109,43.1566,'NY'],['Baton Rouge',-91.1871,30.4515,'LA'],['Little Rock',-92.2896,34.7465,'AR'],['Knoxville',-83.9207,35.9606,'TN'],['Providence',-71.4128,41.824,'RI'],['Hartford',-72.6851,41.7637,'CT'],['Sioux Falls',-96.7311,43.5446,'SD'],
 ['Fargo',-96.7898,46.8772,'ND'],['Billings',-108.5007,45.7833,'MT'],['Cheyenne',-104.8202,41.14,'WY'],['Burlington',-73.2121,44.4759,'VT'],['Manchester',-71.4548,42.9956,'NH'],['Portland (Maine)',-70.2568,43.6591,'ME'],['Wilmington',-75.5398,39.7391,'DE'],['Charleston',-79.9311,32.7765,'SC'],['Columbia',-81.0348,34.0007,'SC'],['Charleston (West Virginia)',-81.6326,38.3498,'WV'],
 ['Jackson',-90.1848,32.2988,'MS'],['Mobile',-88.0399,30.6954,'AL'],['Montgomery',-86.3,32.3792,'AL'],['Savannah',-81.0998,32.0809,'GA'],['Lexington',-84.5037,38.0406,'KY'],['Madison',-89.4012,43.0731,'WI'],['Grand Rapids',-85.6681,42.9634,'MI'],['Lansing',-84.5555,42.7325,'MI'],['St. Paul',-93.09,44.9537,'MN'],['Lincoln',-96.6852,40.8136,'NE'],
 ['Topeka',-95.689,39.0558,'KS'],['Santa Fe',-105.9378,35.687,'NM'],['Reno',-119.8138,39.5296,'NV'],['Carson City',-119.7674,39.1638,'NV'],['Flagstaff',-111.6513,35.1983,'AZ'],['Salem',-123.0351,44.9429,'OR'],['Eugene',-123.0868,44.0521,'OR'],['Tacoma',-122.4443,47.2529,'WA'],['Olympia',-122.9007,47.0379,'WA'],['Fairbanks',-147.7164,64.8378,'AK'],
 ['Juneau',-134.4197,58.3019,'AK'],['Helena',-112.0391,46.5891,'MT'],['Bismarck',-100.7837,46.8083,'ND'],['Rapid City',-103.231,44.0805,'SD'],['Pierre',-100.3464,44.3683,'SD'],['Casper',-106.3131,42.8501,'WY'],['Montpelier',-72.5754,44.2601,'VT'],['Concord',-71.5376,43.2081,'NH'],['Augusta (Maine)',-69.7795,44.3106,'ME'],['Dover',-75.5244,39.1582,'DE'],
 ['Albany',-73.7562,42.6526,'NY'],['Trenton',-74.7429,40.2171,'NJ'],['Atlantic City',-74.4229,39.3643,'NJ'],['Harrisburg',-76.8867,40.2732,'PA'],['Annapolis',-76.4922,38.9784,'MD'],['Tallahassee',-84.2807,30.4383,'FL'],['Fort Lauderdale',-80.1373,26.1224,'FL'],['Key West',-81.78,24.5551,'FL'],['Springfield',-89.6501,39.7817,'IL'],['Fort Wayne',-85.1394,41.0793,'IN'],
 ['Cedar Rapids',-91.6656,41.9779,'IA'],['Toledo',-83.5379,41.6528,'OH'],['Akron',-81.519,41.0814,'OH'],['Worcester',-71.8023,42.2626,'MA'],['New Haven',-72.9279,41.3083,'CT'],['Corpus Christi',-97.3964,27.8006,'TX'],['Laredo',-99.5075,27.5306,'TX'],['Lubbock',-101.8552,33.5779,'TX'],['Bakersfield',-119.0187,35.3733,'CA'],['Long Beach',-118.1937,33.7701,'CA'],
 ['Chattanooga',-85.3097,35.0456,'TN'],['Asheville',-82.5515,35.5951,'NC'],['Greensboro',-79.792,36.0726,'NC'],['Norfolk',-76.2859,36.8508,'VA'],['Shreveport',-93.7502,32.5252,'LA'],['Biloxi',-88.8853,30.396,'MS'],['Fayetteville',-94.1574,36.0626,'AR'],['Provo',-111.6585,40.2338,'UT'],['Pocatello',-112.4455,42.8713,'ID'],['Jefferson City',-92.1735,38.5767,'MO'],
 ['Green Bay',-88.0133,44.5133,'WI'],['Duluth',-92.1005,46.7867,'MN'],['Huntington',-82.4452,38.4192,'WV'],['Hilo',-155.0868,19.7074,'HI'],['Newport',-71.3128,41.4901,'RI'],['Missoula',-113.994,46.8721,'MT']
];

const FIRST = ['James','Michael','Robert','John','David','William','Chris','Joshua','Matthew','Anthony','Tyler','Brandon','Marcus','DeShawn','Jamal','Andre','Carlos','Miguel','Luis','José','Kevin','Brian','Eric','Ryan','Jason','Daniel','Kenji','Raj','Mason','Logan',
 'Jennifer','Ashley','Jessica','Emily','Sarah','Amanda','Brittany','Samantha','Nicole','Megan','Taylor','Rachel','Latoya','Aaliyah','Keisha','Maria','Sofia','Camila','Elena','Grace','Olivia','Hannah','Chloe','Abigail','Mei','Priya','Danielle','Lauren','Victoria','Kayla'];
const LAST = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez','Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin','Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Ramirez','Lewis','Robinson',
 'Walker','Young','Allen','King','Wright','Scott','Torres','Nguyen','Hill','Flores','Green','Adams','Nelson','Baker','Hall','Rivera','Campbell','Mitchell','Carter','Roberts','Kim','Patel','Chen','O’Brien','Murphy','Kowalski','Washington','Jefferson','Cooper','Reed'];
const STREETS = ['Main St','Oak St','Maple Ave','Elm St','Washington Ave','Lincoln Blvd','Jefferson St','Madison Ave','Park Ave','2nd St','3rd Ave','5th St','8th Ave','12th St','Broadway','Cedar Ln','Pine St','Walnut St','Chestnut St','Highland Ave','Sunset Blvd','Lakeview Dr','River Rd','Church St','Mill Rd','Martin Luther King Jr Blvd',
 'Franklin St','Jackson Ave','Cherry Ln','Spruce St','Willow Creek Rd','Industrial Pkwy','County Road 12','Airport Rd','Railroad Ave','Market St','College Ave','Dogwood Dr','Magnolia Ave','Union St'];

/* Diagnosen: Text, Fachabteilung, Paramedic (ALS) nötig */
const DIAG = [
 ['Herzinfarkt (STEMI)','Cardiac / STEMI Center',1],['Herzrhythmusstörung','Cardiac / STEMI Center',1],['Brustschmerzen','Cardiac / STEMI Center',0],['Herzstillstand (Cardiac Arrest)','Cardiac / STEMI Center',1],['Schlaganfall','Stroke Center',1],['Krampfanfall','Stroke Center',0],
 ['Polytrauma','Trauma Center',1],['Schusswunde','Trauma Center',1],['Stichwunde','Trauma Center',1],['Schädel-Hirn-Trauma','Trauma Center',1],['Wirbelsäulenverletzung','Trauma Center',0],['Oberschenkelfraktur','Trauma Center',0],['Amputationsverletzung','Trauma Center',1],
 ['Platzwunde','Emergency Medicine',0],['Prellungen','Emergency Medicine',0],['Unterarmfraktur','Emergency Medicine',0],['Atemnot','Emergency Medicine',0],['Asthmaanfall','Emergency Medicine',0],['Anaphylaxie','Emergency Medicine',1],['Unterzuckerung','Emergency Medicine',0],['Bewusstlosigkeit','Emergency Medicine',1],['Dehydrierung','Emergency Medicine',0],
 ['Hitzschlag','Emergency Medicine',0],['Unterkühlung','Emergency Medicine',0],['Opioid-Überdosis','Emergency Medicine',1],['Alkoholvergiftung','Emergency Medicine',0],['Kohlenmonoxidvergiftung','Emergency Medicine',1],['Rauchgasvergiftung','Emergency Medicine',0],['Tierbiss','Emergency Medicine',0],['Schlangenbiss','Emergency Medicine',1],['Kontakt mit Gefahrstoff','Emergency Medicine',0],
 ['Akutes Abdomen','General Surgery',0],['Magenblutung','General Surgery',1],['Blinddarmentzündung','General Surgery',0],['Verbrennungen 2. Grades','Burn Center',0],['Schwere Verbrennungen','Burn Center',1],['Stromunfall','Burn Center',1],['Beinahe-Ertrinken','Intensive Care (ICU)',1],['Sepsis','Intensive Care (ICU)',1],['Beatmungspflicht','Intensive Care (ICU)',1],
 ['Geburt','Labor & Delivery',0],['Schwangerschaftskomplikation','Labor & Delivery',1],['Fieberkrampf (Kind)','Pediatrics',0],['Fremdkörper in den Atemwegen (Kind)','Pediatrics',1],['Frühgeborenes','Pediatrics',1],['Psychische Krise','Behavioral Health',0]
];

/* Anforderungs-Rollen: Einsätze fordern Rollen an, mehrere Fahrzeugtypen erfüllen eine Rolle */
const ROLES = {
 ENG:['Engine',['Engine','Rescue Engine','Quint','Squad']], LAD:['Ladder / Truck Company',['Ladder','Tower Ladder','Quint']], TOWER:['Tower Ladder',['Tower Ladder']], RES:['Rescue mit Hydraulikgerät',['Heavy Rescue','Squad','Rescue Engine']], HRES:['Heavy Rescue',['Heavy Rescue','Squad']],
 TEND:['Water Tender',['Water Tender','Wildland Tender']], BRUSH:['Brush Truck / Type 6',['Brush Truck','Type 6 Engine','Type 3 Engine']], FOAM:['Foam Unit',['Foam Unit']], USAR:['USAR Truck',['USAR Truck']], DIVE:['Dive Team',['Dive Rescue Unit','Police Dive Team']], HAZ:['HazMat Unit',['HazMat Unit']], DECON:['Decon Unit',['Decon Unit']],
 AIRL:['Air & Light Unit',['Air & Light Unit']], REHAB:['Rehab Unit',['Rehab Unit']], BC:['Battalion Chief',['Battalion Chief','Deputy Chief']], DC:['Deputy Chief',['Deputy Chief']], SAFE:['Safety Officer',['Safety Officer']], CMD:['Mobile Command Post',['Mobile Command Post']], MARSH:['Fire Marshal',['Fire Marshal']],
 ARFF:['ARFF Crash Tender',['ARFF Crash Tender']], ARFFR:['ARFF Fahrzeug',['ARFF Rapid','ARFF Crash Tender']], FBOAT:['Fire Boat',['Fire Boat']],
 WENG:['Wildland Engine',['Type 3 Engine','Type 6 Engine']], WT3:['Type 3 Engine',['Type 3 Engine']], SHOT:['Hotshot Crew',['Hotshot Crew Buggy']], DOZ:['Dozer',['Dozer Transport']], WTEND:['Wildland Tender',['Wildland Tender','Water Tender']], WPAT:['Wildland Patrol',['Prevention Patrol','Type 6 Engine','Wildland Division Chief']], WDIV:['Wildland Division Chief',['Wildland Division Chief']], CAMP:['Fire Camp Support',['Fire Camp Support']], HTAC:['Helitack Helicopter',['Helitack Helicopter']],
 AMB:['Ambulance',['ALS Ambulance','BLS Ambulance','Critical Care Transport','Bariatric Ambulance']], ALS:['Paramedic (ALS)',['ALS Ambulance','Paramedic Fly Car','EMS Physician','EMS Supervisor']], TRANS:['Transfer Ambulance',['Transfer Ambulance','BLS Ambulance']], EMSUP:['EMS Supervisor',['EMS Supervisor']], DOC:['EMS Physician',['EMS Physician']], CCT:['Critical Care Transport',['Critical Care Transport']], BARI:['Bariatric Ambulance',['Bariatric Ambulance']], NICU:['Neonatal Transport',['Neonatal Transport']], TEMS:['Tactical EMS',['Tactical EMS']], MCI:['MCI Support Unit',['MCI Support Unit']], AMBUS:['Ambulance Bus',['Ambulance Bus']], CRISIS:['Crisis Response Team',['Crisis Response Team']], MEDEVAC:['Medical Helicopter',['Medical Helicopter']],
 PD:['Police Patrol',['Patrol SUV','Patrol Sedan','Patrol Sergeant','Traffic Unit','Police K-9']], PSGT:['Patrol Sergeant',['Patrol Sergeant']], MOTOR:['Motorcycle Officer',['Police Motorcycle','Trooper Motorcycle']], TRAF:['Traffic Unit',['Traffic Unit','Police Motorcycle','Crash Reconstruction']], K9:['K-9 Unit',['Police K-9','Sheriff K-9','Trooper K-9']], DET:['Detectives',['Detective Unit','Undercover Car']], GANG:['Gang Unit',['Undercover Car']], CSU:['Crime Scene Unit',['Crime Scene Unit','FBI Evidence Response']], PVAN:['Prisoner Transport',['Prisoner Transport Van','Jail Transport','Jail Bus']], MOUNT:['Mounted Unit',['Mounted Unit','Sheriff Posse']], MFF:['Mobile Field Force',['Mobile Field Force']], PCMD:['Police Command Post',['Police Command Post','Sheriff Command Post']], DRONE:['Drone Unit',['Drone Unit']],
 SWATA:['Armored Vehicle',['SWAT Armored Vehicle','Sheriff SERT','State Tactical Team']], SWAT:['SWAT Team',['SWAT Van','SWAT Armored Vehicle','Sheriff SERT','State Tactical Team']], NEG:['Crisis Negotiators',['Negotiator Unit']], BOMB:['Bomb Squad',['Bomb Squad Truck']], TCV:['Bomb Containment',['Bomb Containment']], AIR:['Law Enforcement Helicopter',['Police Helicopter','Sheriff Helicopter','State Police Helicopter']], HARB:['Patrol Boat',['Police Boat','Sheriff Boat']],
 LAW:['Law Enforcement',['Patrol SUV','Patrol Sedan','Patrol Sergeant','Traffic Unit','Deputy SUV','Deputy Sedan','Deputy Pickup','Sheriff Sergeant','Trooper Sedan','Trooper SUV','Unmarked Trooper','Trooper Sergeant']],
 SO:['Sheriff Deputy',['Deputy SUV','Deputy Sedan','Deputy Pickup','Sheriff Sergeant','Sheriff K-9']], SSGT:['Sheriff Sergeant',['Sheriff Sergeant']], SK9:['Sheriff K-9',['Sheriff K-9']], SDET:['Sheriff Detective',['Sheriff Detective']], WARR:['Warrant Team',['Warrant Team']], CIVIL:['Civil Process Unit',['Civil Process Unit']], JAIL:['Jail Transport',['Jail Transport','Jail Bus']], JBUS:['Jail Bus',['Jail Bus']], SERT:['Special Response Team',['Sheriff SERT']], POSSE:['Mounted Posse',['Sheriff Posse']], SCMD:['Sheriff Command Post',['Sheriff Command Post']], SBOAT:['Sheriff Boat',['Sheriff Boat']], SAIR:['Sheriff Helicopter',['Sheriff Helicopter']],
 HP:['State Trooper',['Trooper Sedan','Trooper SUV','Unmarked Trooper','Trooper Sergeant','Trooper K-9']], HSGT:['State Police Sergeant',['Trooper Sergeant']], HK9:['State Police K-9',['Trooper K-9']], RECON:['Crash Reconstruction',['Crash Reconstruction']], CVE:['Commercial Vehicle Enforcement',['Commercial Enforcement']], DUI:['DUI Mobile Unit',['DUI Mobile Unit']], STAC:['State Tactical Team',['State Tactical Team']], HAIR:['State Police Helicopter',['State Police Helicopter']], UNM:['Unmarked Trooper',['Unmarked Trooper']],
 FBI:['FBI Special Agents',['FBI Special Agent']], ERT:['Evidence Response Team',['FBI Evidence Response']], FSWAT:['FBI SWAT',['FBI SWAT']], FCMD:['FBI Command Post',['FBI Command Post']], DEA:['DEA Agents',['DEA Agents']], DLAB:['DEA Lab Team',['DEA Lab Team']], ATF:['ATF Agents',['ATF Agents']], NRT:['ATF Response Team',['ATF Response Team']], USMS:['U.S. Marshals',['U.S. Marshals','Fugitive Task Force']], MTRANS:['Marshals Transport',['Marshals Transport']], FTF:['Fugitive Task Force',['Fugitive Task Force']], USSS:['Secret Service',['Secret Service']], CAT:['Counter Assault Team',['Secret Service CAT']], HSI:['HSI Agents',['HSI Agents']], BP:['Border Patrol',['Border Patrol SUV']], CBPAIR:['CBP Helicopter',['CBP Helicopter']],
 RBS:['Coast Guard Boat',['Response Boat','Motor Lifeboat']], MLB:['Motor Lifeboat',['Motor Lifeboat']], CUT:['Cutter',['Coast Guard Cutter']], CGT:['Coast Guard Shore Unit',['Coast Guard Truck']], POLL:['Pollution Unit',['Coast Guard Pollution Unit']], CGH:['Coast Guard Helicopter',['Coast Guard Helicopter']],
 RANG:['Park Ranger',['Park Ranger SUV','Park Ranger Pickup','Ranger Rescue Unit']], RRES:['Ranger Rescue',['Ranger Rescue Unit','Mountain Rescue']], WARD:['Game Warden',['Game Warden','Warden K-9']], WK9:['Warden K-9',['Warden K-9']], WBOAT:['Warden Boat',['Warden Boat']],
 SAR:['Search and Rescue Team',['SAR Team','Mountain Rescue']], SARK:['SAR K-9 Team',['SAR K-9 Team']], MTN:['Mountain Rescue',['Mountain Rescue']], SWIFT:['Swiftwater Team',['Swiftwater Team']], SARC:['SAR Command',['SAR Command']], SARH:['Rescue Helicopter',['SAR Helicopter','Coast Guard Helicopter','Guard Helicopter']],
 ME:['Medical Examiner',['ME Investigator']], MEV:['ME Transport Van',['ME Transport Van']], DMORT:['Mass Fatality Unit',['Mass Fatality Unit']], AC:['Animal Control',['Animal Control','Animal Rescue Unit']], ACR:['Animal Rescue Unit',['Animal Rescue Unit']],
 TOW:['Tow Truck',['Tow Truck','Heavy Wrecker']], HTOW:['Heavy Wrecker',['Heavy Wrecker']], SSP:['Safety Service Patrol',['Safety Service Patrol']], TCT:['Traffic Control',['Traffic Control Truck','Safety Service Patrol']], ROAD:['Road Crew',['Road Crew Truck']], PLOW:['Snowplow',['Snowplow']],
 POWER:['Electric Utility',['Electric Troubleshooter','Bucket Truck']], BUCKET:['Line Crew',['Bucket Truck']], GAS:['Gas Company',['Gas Emergency Unit']], WATER:['Water Department',['Water Department']], TEL:['Telecom Unit',['Telecom Unit']],
 EM:['Emergency Management',['Emergency Manager']], MEOC:['Mobile EOC',['Mobile EOC']], SHEL:['Shelter Support',['Shelter Support']], GEN:['Generator Unit',['Generator Unit']], DAM:['Damage Assessment',['Damage Assessment']],
 GTR:['National Guard Truck',['Guard Tactical Truck']], GMP:['National Guard MP',['Guard Military Police']], GENG:['National Guard Engineers',['Guard Engineers']], CST:['Civil Support Team',['Civil Support Team']], GHELI:['National Guard Helicopter',['Guard Helicopter']]
};
for(const org of Object.keys(HOSTS)) for(const g of new Set(VEHICLES.filter(v=>v[2]===org).map(v=>v[3]))) if(GROUP_HOST[g]) GROUP_HOST[g].push('super'+org);
