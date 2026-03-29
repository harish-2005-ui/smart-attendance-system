const mongoose = require('mongoose');
require('dotenv').config();
const StudentList = require('./models/StudentList');

const students = [
  { rollNumber: '22P601', name: 'AGATHEESWARAN N' },
  { rollNumber: '22P602', name: 'AKSHAY DAS M C G' },
  { rollNumber: '22P603', name: 'ANBARASU' },
  { rollNumber: '22P604', name: 'ANIRUDHH RAKESH' },
  { rollNumber: '22P606', name: 'BALASURYA D' },
  { rollNumber: '22P608', name: 'DHEEPIKA S P' },
  { rollNumber: '22P609', name: 'GOPI DIVAKAR' },
  { rollNumber: '22P610', name: 'HARISH N' },
  { rollNumber: '22P611', name: 'JOSHWA J' },
  { rollNumber: '22P612', name: 'KATHIR' },
  { rollNumber: '22P613', name: 'KISHORNATH A' },
  { rollNumber: '22P614', name: 'LALITHAA SRE G' },
  { rollNumber: '22P616', name: 'MADHESH V' },
  { rollNumber: '22P617', name: 'MARISELVAM B' },
  { rollNumber: '22P618', name: 'NISHANTH K' },
  { rollNumber: '22P619', name: 'SURUTHI R' },
  { rollNumber: '22P620', name: 'RAJKUMAR T' },
  { rollNumber: '22P621', name: 'RAMAKRISHNAN K' },
  { rollNumber: '22P622', name: 'RITHIKA G' },
  { rollNumber: '22P623', name: 'RUTHISH S' },
  { rollNumber: '22P624', name: 'MOHNISH KHANNA S' },
  { rollNumber: '22P626', name: 'S.SANJAI' },
  { rollNumber: '22P627', name: 'B.SANTHIYA' },
  { rollNumber: '22P628', name: 'S SIVA PRAVIN' },
  { rollNumber: '22P629', name: 'SUKANTH N R' },
  { rollNumber: '22P630', name: 'SUMANTH P K' },
  { rollNumber: '22P632', name: 'VIGNESH S' },
  { rollNumber: '22P634', name: 'D.VINOTHINI' },
  { rollNumber: '22P635', name: 'RAHUL K' },
  { rollNumber: '22P636', name: 'M.SIVA PARAMAN' },
  { rollNumber: '22P637', name: 'HARI RAGAVENDAR R P' },
  { rollNumber: '22P638', name: 'RITHESH J' },
  { rollNumber: '22P921', name: 'NARENDHIRAN S' },
  { rollNumber: '23P901', name: 'ARAVIND J' },
  { rollNumber: '23P902', name: 'DEEPAK V' },
  { rollNumber: '23P903', name: 'GURHUBHARHAN.C' },
  { rollNumber: '23P904', name: 'HARIPRASATH A' },
  { rollNumber: '23P905', name: 'R.JAWAHAR' },
  { rollNumber: '23P906', name: 'MANI BHARATHI K' },
  { rollNumber: '23P907', name: 'PRADEEPKUMAR.R' },
  { rollNumber: '23P908', name: 'SAKTHIVEL K' },
  { rollNumber: '23P909', name: 'KISHORE BALAJI.P' },
  { rollNumber: '23P910', name: 'VARUN KARTHICK C K' },
  { rollNumber: '23P911', name: 'APOORVARAJA B' },
  { rollNumber: '23P912', name: 'GIRIDHARAN T' },
  { rollNumber: '23P913', name: 'M. SAJITHKANNA' },
  { rollNumber: '23P914', name: 'B.MUKILAN' },
  { rollNumber: '23P915', name: 'ARUNAGIRI S' },
  { rollNumber: '23P916', name: 'SURENDRAN' },
  { rollNumber: '23P917', name: 'PRAMOTH D' },
  { rollNumber: '23P918', name: 'TEJAS. N' },
  { rollNumber: '23P919', name: 'JAYABALAJI B' },
];

mongoose.connect(process.env.MONGO_URI).then(async () => {
    console.log('Connected DB for Seeding');
    for (let s of students) {
        await StudentList.findOneAndUpdate({ rollNumber: s.rollNumber }, s, { upsert: true });
    }
    console.log('Seeding complete. Inserted/Updated ' + students.length + ' students.');
    process.exit(0);
}).catch(err => {
    console.error(err);
    process.exit(1);
});
