// Timetable data — BE (SW) Production Engineering, Sem 8
// Staff-to-subject mapping so selecting a faculty shows only their subjects

const TIMETABLE_DATA = {

    // Each staff member and the subjects they handle
    staff: [
        {
            name: "Renjin J Bright",
            subjects: [
                { code: "19P017", title: "Composite Materials Processing" },
                { code: "19P711", title: "Innovation Practices" }
            ]
        },
        {
            name: "Saravanakumar K",
            subjects: [
                { code: "19P020", title: "Six Sigma" }
            ]
        },
        {
            name: "Rajasudha R",
            subjects: [
                { code: "19P601", title: "Quantitative Methods in Management" }
            ]
        },
        {
            name: "Pratheesh Kumar M R",
            subjects: [
                { code: "19P602", title: "Jigs, Fixtures and Die Design" }
            ]
        },
        {
            name: "Rajesh R",
            subjects: [
                { code: "19P603", title: "Design for Manufacture and Assembly" }
            ]
        },
        {
            name: "Naveen Anthuvan R",
            subjects: [
                { code: "19P604", title: "Automation and Robotics" }
            ]
        },
        {
            name: "Jagatheeshkumar S",
            subjects: [
                { code: "19P004", title: "Sustainable Development Goals for Manufacturing Industries" }
            ]
        },
        {
            name: "Muthuram N",
            subjects: [
                { code: "19P611", title: "CAD, CAM and CAE Laboratory" }
            ]
        },
        {
            name: "Hari Chelvan S",
            subjects: [
                { code: "19P611", title: "CAD, CAM and CAE Laboratory" }
            ]
        },
        {
            name: "Vignesh H",
            subjects: [
                { code: "19P800", title: "Industrial Training VIII" }
            ]
        },
        {
            name: "Vigneswaran C",
            subjects: [
                { code: "19P711", title: "Innovation Practices" }
            ]
        },
        {
            name: "Mohanraj R",
            subjects: [
                { code: "19P711", title: "Innovation Practices" }
            ]
        }
    ],

    // Period options — includes single periods AND multi-period blocks
    // (labs typically run 4 periods, some classes run 2 periods back-to-back)
    periods: [
        // Single periods
        { value: "1",     label: "Period 1",       time: "8:30 – 9:20" },
        { value: "2",     label: "Period 2",       time: "9:20 – 10:10" },
        { value: "3",     label: "Period 3",       time: "10:30 – 11:20" },
        { value: "4",     label: "Period 4",       time: "11:20 – 12:10" },
        { value: "5",     label: "Period 5",       time: "1:40 – 2:30" },
        { value: "6",     label: "Period 6",       time: "2:30 – 3:20" },
        { value: "7",     label: "Period 7",       time: "3:30 – 4:20" },
        { value: "8",     label: "Period 8",       time: "4:20 – 5:10" },
        { value: "9",     label: "Period 9",       time: "5:30 – 6:20" },
        { value: "10",    label: "Period 10",      time: "6:20 – 7:10" },
        { value: "11",    label: "Period 11",      time: "7:15 – 8:05" },
        { value: "12",    label: "Period 12",      time: "8:05 – 8:55" },

        // 2-period blocks (back-to-back classes)
        { value: "1-2",   label: "Period 1–2",     time: "8:30 – 10:10" },
        { value: "3-4",   label: "Period 3–4",     time: "10:30 – 12:10" },
        { value: "5-6",   label: "Period 5–6",     time: "1:40 – 3:20" },
        { value: "7-8",   label: "Period 7–8",     time: "3:30 – 5:10" },
        { value: "9-10",  label: "Period 9–10",    time: "5:30 – 7:10" },
        { value: "11-12", label: "Period 11–12",   time: "7:15 – 8:55" },

        // 3-period blocks (Industrial Training)
        { value: "2-4",   label: "Period 2–4",     time: "9:20 – 12:10" },

        // 4-period blocks (lab sessions)
        { value: "1-4",   label: "Period 1–4",     time: "8:30 – 12:10" },
        { value: "5-8",   label: "Period 5–8 (Lab)",  time: "1:40 – 5:10" },
        { value: "6-9",   label: "Period 6–9",     time: "2:30 – 6:20" },
        { value: "9-12",  label: "Period 9–12 (Lab)", time: "5:30 – 8:55" }
    ]
};
