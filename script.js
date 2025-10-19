

 let courses = [];
 let optCourses = [];

function parseCSVWithArrays(text) {
      const lines = text.split('\n').filter(line => line.trim() !== '');
      const headers = lines[0].split(',').map(h => h.trim());
      
      const data = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const obj = {};
        let currentIndex = 0;
        
        for (let j = 0; j < headers.length; j++) {
          const header = headers[j];
          
          if (currentIndex >= line.length) {
            obj[header] = '';
            continue;
          }
          
          // Αν το τρέχον character είναι '[', τότε είναι array που περιέχει κόμματα
          if (line[currentIndex] === '[') {
            let bracketCount = 1;
            let endIndex = currentIndex + 1;
            
            // Βρες το σημείο όπου κλείνει ο πίνακας
            while (endIndex < line.length && bracketCount > 0) {
              if (line[endIndex] === '[') bracketCount++;
              if (line[endIndex] === ']') bracketCount--;
              endIndex++;
            }
            
            obj[header] = line.substring(currentIndex, endIndex);
            currentIndex = endIndex + 1; // +1 για το κόμμα που ακολουθεί
          } else {
            // Απλή τιμή χωρίς ειδικούς χαρακτήρες
            const nextComma = line.indexOf(',', currentIndex);
            if (nextComma === -1) {
              obj[header] = line.substring(currentIndex);
              currentIndex = line.length;
            } else {
              obj[header] = line.substring(currentIndex, nextComma);
              currentIndex = nextComma + 1;
            }
          }
        }
        data.push(obj);
      }
      
      return data;
    }

    function transformCourse(row) {
      return {
        courseName: row.courseName,
        ects: parseFloat(row.ects) || 0,
        prerequisites: row.prerequisites || "",
        minYear: parseInt(row.minYear) || 1,
        fallSuccessRate: parseFloat(row.fallSuccessRate) || null,
        springSuccessRate: parseFloat(row.springSuccessRate) || null,
        septemberSucessRate: parseFloat(row.septemberSucessRate) || null,
        semesters: row.semesters || "",
        emvolimi: row.emvolimi === "true",
        emvolimiSuccessRate: parseFloat(row.emvolimiSuccessRate) || null
      };
    }

    function transformOptCourse(row) {
      return {
        courseName: row.courseName,
        ects: parseFloat(row.ects) || 0,
        category: row.category,
        prerequisites: row.prerequisites || "",
        minYear: parseInt(row.minYear) || 1,
        fallSuccessRate: parseFloat(row.fallSuccessRate) || null,
        springSuccessRate: parseFloat(row.springSuccessRate) || null,
        septemberSucessRate: parseFloat(row.septemberSucessRate) || null,
        semesters: row.semesters || "",
        emvolimi: row.emvolimi === "true",
        emvolimiSuccessRate: parseFloat(row.emvolimiSuccessRate) || null,
        possibility: parseFloat(row.possibility) || null
      };
    }

    document.getElementById("loadBtn").addEventListener("click", () => {
      let coursesFile = document.getElementById("coursesFile").files[0];
      let optCoursesFile = document.getElementById("optCoursesFile").files[0];

      courses = [];
      optCourses = [];

      if (coursesFile && optCoursesFile) {
        Promise.all([
          new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = function(e) {
              const text = e.target.result;
              const data = parseCSVWithArrays(text);
              courses = data.map(transformCourse);
              resolve();
            };
            reader.readAsText(coursesFile);
          }),
          new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = function(e) {
              const text = e.target.result;
              const data = parseCSVWithArrays(text);
              optCourses = data.map(transformOptCourse);
              resolve();
            };
            reader.readAsText(optCoursesFile);
          })
        ]).then(() => {
            document.getElementById("output").textContent ="Loaded Sucessfully"
        //   document.getElementById("output").textContent =
        //     "Courses:\n" + JSON.stringify(courses, null, 2) +
        //     "\n\nOptCourses:\n" + JSON.stringify(optCourses, null, 2);
             renderCourses();
           
        });
        
      }  else {
        document.getElementById("output").textContent = "Please select both CSV files.";
      }
    });
// Συνάρτηση για τη δημιουργία του γραφήματος
let frequencyChart = null;

let useProgressLogging = false; //για έλεγχο 1 φοιτητή



// Αρχική εμφάνιση μαθημάτων



const maxECTSPerSemester = 46;
const totalStudents = 100;

// Κλάση Φοιτητή
class Student {
    constructor() {
        this.passedCourses = new Set();
        this.failedCoursesThisYear = new Map(); 
        this.semester = 1;
        this.ectsThisSemester = 0;
        this.failedSemestersCount = 0; // Μετρητής για συνεχόμενα εξάμηνα χωρίς κανένα μάθημα
        this.noPassSemestersCount = 0; // Νέος μετρητής: συνεχόμενα εξάμηνα χωρίς να περνάει μάθημα
        this.hasDroppedOut = false;
        this.courseAttempts = new Map(); 
        
       
    }

 

    enroll(courses) {
        const availableCourses = [];
        const failedCoursesThisYear = [];
        let passedAnyCourse = false;
        
        for (const course of courses) {
            if (this.ectsThisSemester + 6 > maxECTSPerSemester) break;
            if (this.canTakeCourse(course)) {
                availableCourses.push(course);
                this.ectsThisSemester += course.ects;
            }
        }
        
     log("📚 Πήρα στο " + this.semester + "ο εξάμηνο:" + availableCourses.map(course => course.courseName).join(", "));
        const SumEctsThisSemester = availableCourses.reduce((sum, course) => sum + course.ects, 0);
       log("🎯 Συνολικά ECTS αυτό το εξάμηνο: " + SumEctsThisSemester);
        
        availableCourses.forEach(course => {
            if (this.passCourse(course)) {
                this.passedCourses.add(course.courseName);
                this.ectsThisSemester += course.ects;
                passedAnyCourse = true;

                if (this.failedCoursesThisYear.has(course.courseName)) {
                    this.failedCoursesThisYear.delete(course.courseName);
            }
        }   
        else{
            this.failedCoursesThisYear.set(course.courseName, course);
        }
     
        });
        // Εξετάσεις Σεπτεμβρίου και εμβολίμων ΜΟΝΟ μετά το εαρινό εξάμηνο
        const isSpring = this.semester % 2 === 0;
        if (isSpring && this.failedCoursesThisYear.size > 0) {
            log("Μαθήματα που δεν πέρασα φέτος πριν την εξεταστική Σεπτεμβρίου/Εμβόλιμη: " + Array.from(this.failedCoursesThisYear.keys()).join(", "));
            log("📅 --- ΕΞΕΤΑΣΤΙΚΗ ΣΕΠΤΕΜΒΡΙΟΥ/ΕΜΒΟΛΙΜΗ ---");
            
            // Δημιουργούμε αντίγραφο για να μην αλλάξει ο iterator κατά τη διάρκεια της επανάληψης
            const failedCoursesCopy = new Map(this.failedCoursesThisYear);
            
            for (const [courseName, course] of failedCoursesCopy) {
                log("Δίνω εξέταση Σεπτεμβρίου το " + course.courseName + " με πιθανότητα Επιτυχίας:" + course.septemberSucessRate);
                const passSep = Math.random() < course.septemberSucessRate;
                
                if (passSep) {
                    log("✅ Πέρασα το Σεπτέμβρη το " + course.courseName);
                    this.passedCourses.add(course.courseName);
                    this.failedCoursesThisYear.delete(course.courseName);
                } else {
                    log("❌ Απέτυχα το Σεπτέμβρη το " + course.courseName);
                    
                    // Εμβόλιμες εξετάσεις - ΜΟΝΟ αν το μάθημα το επιτρέπει
                    if (course.emvolimi) {

                        log("Δίνω εμβόλιμη εξέταση στο " + course.courseName + " με πιθανότητα Επιτυχίας:" + course.emvolimiSuccessRate);
                        const passEmv = Math.random() < course.emvolimiSuccessRate;
                        
                        if (passEmv) {
                            log("✅ Πέρασα εμβόλιμα το " + course.courseName);
                            this.passedCourses.add(course.courseName);
                            this.failedCoursesThisYear.delete(course.courseName);
                        } else {
                            log("❌Απέτυχα εμβόλιμα το " + course.courseName);
                        }
                    }
                }
            }
            
            log("❌ Τελικά failed courses μετά Σεπτεμβρίου/Εμβόλιμης:"+ Array.from(this.failedCoursesThisYear.keys()).join(", "));
        }
       
        
        
        
        
        // Ενημέρωση μετρητή για συνεχόμενα εξάμηνα χωρίς να περνάει μάθημα
        if (!passedAnyCourse && availableCourses.length > 0) {
            this.noPassSemestersCount++;
            log(`❌❌ Δεν πέρασα κανένα μάθημα αυτό το εξάμηνο. Μετρητής noPass: ${this.noPassSemestersCount}`);
        } else {
            this.noPassSemestersCount = 0; // Μηδενισμός αν πέρασε έστω ένα μάθημα
        }
        
        // Έλεγχος για παραίτηση μετά από 4 χρόνια (8 εξάμηνα) χωρίς να περνάει μάθημα
        if (this.noPassSemestersCount >= 7 && !this.hasDroppedOut) {
            const dropoutChance = 0.8;
            if (Math.random() < dropoutChance) {
                this.hasDroppedOut = true;
                log("❌❌❌Παράτησα τη σχολή μετά από 4 χρόνια χωρίς να περνάω μαθήματα");
                return;
            }
        }
        
        // Έλεγχος για παραίτηση λόγω χαμηλής επιτυχίας τα πρώτα 3.5 χρόνια
        // Εξαιρούμε τα μαθήματα cs108, cs208, cs109, cs209 από τον αριθμό
        if (this.semester >= 7 && !this.hasDroppedOut) {
            const excludedCourses = ["cs108", "cs208", "cs109", "cs209"];
            const relevantPassedCourses = Array.from(this.passedCourses).filter(
                courseName => !excludedCourses.includes(courseName)
            );
            
          
            
            if (relevantPassedCourses.length <= 3) {
                const dropoutChance = 0.75;
                if (Math.random() < dropoutChance) {
                    this.hasDroppedOut = true;
                    log(`❌❌❌Παράτησα τη σχολή μετά από 3.5 χρόνια με μόνο ${relevantPassedCourses.length} σχετικά περασμένα μαθήματα`);
                    return;
                }
            }
        }
        
        // Παλιός μετρητής για συνεχόμενα εξάμηνα χωρίς κανένα μάθημα (κρατάω τον για συμβατότητα)
        if (!passedAnyCourse && availableCourses.length > 0) {
            this.failedSemestersCount++;
            log(`❌❌ Δεν πέρασα κανένα μάθημα αυτό το εξάμηνο. Μετρητής failed: ${this.failedSemestersCount}`);
        } else {
            this.failedSemestersCount = 0;
        }
        
        // Έλεγχος για παραίτηση μετά από 3 χρόνια χωρίς κανένα μάθημα
        if (this.failedSemestersCount >= 6 && !this.hasDroppedOut) {
            const dropoutChance = 0.8;
            if (Math.random() < dropoutChance) {
                this.hasDroppedOut = true;
                log("❌❌❌ Παράτησα τη σχολή μετά από 3 χρόνια χωρίς να περνάω μαθήματα");
            }
        }
         if (isSpring) {
            this.failedCoursesThisYear.clear();
            
        }
    }

    canTakeCourse(course) {

        const prevSemester= this.failedCoursesThisYear.has(course.courseName);
    
        
        const passedCourses = this.passedCourses;
         let prerequisites = [];
    if (typeof course.prerequisites === 'string' && course.prerequisites.trim() !== '') {
        try {
          
            // Προσπάθεια να μετατρέψουμε το JSON string σε πίνακα
            prerequisites = JSON.parse(course.prerequisites);
           
        } catch (e) {
            console.error('Error parsing prerequisites:', e);
            prerequisites = [];
        }
    } 
       const prerequisitesMet = prerequisites.length === 0 || 
        prerequisites.some(group => {
            // Κάθε group πρέπει να είναι πίνακας
            if (Array.isArray(group)) {
                return group.every(prereq => passedCourses.has(prereq));
            }
            return false;
        });
       
        const correctSemester = course.semesters.includes(this.semester % 2 === 0 ? "spring" : "fall") || course.semesters.includes("both");
        const hasRoomForECTS = this.ectsThisSemester + course.ects <= maxECTSPerSemester;
        const alreadyPassed = this.passedCourses.has(course.courseName);
        
        return !prevSemester && !alreadyPassed && prerequisitesMet && correctSemester && hasRoomForECTS && course.minYear * 2 - 1 <= this.semester;
    }

    passCourse(course) {
        const isSpring = this.semester % 2 === 0;
        const successRate = isSpring ? course.springSuccessRate : course.fallSuccessRate;

        if (!successRate) {
            return false;
        }
         if (!this.courseAttempts.has(course.courseName)) {
            this.courseAttempts.set(course.courseName, 0);
        }
        this.courseAttempts.set(course.courseName, this.courseAttempts.get(course.courseName) + 1);

        
        log("Δίνω το μάθημα:"+course.courseName +" με πιθανοτητα "+successRate);
        let passed = Math.random() < successRate;
        if (passed) log("✅ Πέρασα το " + course.courseName);
        else log("❌ Δεν πέρασα το " + course.courseName);

        return passed;
    }

    hasGraduated(totalECTS, courses) {
        
        log("Ελέγχω αν αποφοίτησα ECTS: " + calculatePassedECTS(this.passedCourses, courses) + "/" + totalECTS);
        return calculatePassedECTS(this.passedCourses, courses) >= totalECTS;
    }
}

function selectOptCourses(student) {
    let selectedOptCourses = [];
    let ectsCount = 0;
    let categoryCount = { A: 0, B: 0, C: 0 };

    while (ectsCount < 42) {
        // Δημιουργία αντιγράφου του πίνακα optCourses πριν την ταξινόμηση
        let sortedCourses = [...optCourses].sort((a, b) => b.possibility - a.possibility);

        for (let course of sortedCourses) {
            let generalCategory = course.category[0];

            if (ectsCount + course.ects > 42) {
                if (ectsCount == 42) break;
                continue;
            }

            if (categoryCount[generalCategory] >= 4) {
                continue;
            }

            if (selectedOptCourses.some(selectedCourse => selectedCourse.courseName === course.courseName)) {
                continue;
            }

            if (Math.random() > course.possibility) {
                continue;
            }

            if (course.courseName === "cs472" && !student.passedCourses.has("cs371")) {
                continue;
            }

            if (course.courseName === "cs469" && !student.passedCourses.has("cs364")) {
                continue;
            }

            selectedOptCourses.push(course);
            ectsCount += course.ects;
            categoryCount[generalCategory]++;
        }
    }
    
    return selectedOptCourses;
}

function countTotalECTS(courses) {
    return courses.reduce((totalECTS, course) => totalECTS + course.ects, 0);
}

function calculatePassedECTS(passedCourses, courses) {
    return courses
        .filter(course => passedCourses.has(course.courseName))
        .reduce((total, course) => total + course.ects, 0);
}

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function calculateStatistics(graduationPeriods) {

    if (graduationPeriods.length === 0) {
        return { 
            minPeriod: "Δεν βρέθηκαν αποφοιτήσεις", 
            maxPeriod: "Δεν βρέθηκαν αποφοιτήσεις", 
            avgPeriod: "Δεν βρέθηκαν αποφοιτήσεις", 
            medianPeriod: "Δεν βρέθηκαν αποφοιτήσεις", 
            frequency: [] 
        };
    }
    const minPeriod = Math.min(...graduationPeriods);
    const maxPeriod = Math.max(...graduationPeriods);
    const avgPeriod = graduationPeriods.reduce((a, b) => a + b, 0) / graduationPeriods.length;
    const medianPeriod = graduationPeriods.sort((a, b) => a - b)[Math.floor(graduationPeriods.length / 2)];

    const frequencyMap = {};
    graduationPeriods.forEach(period => {
        if (frequencyMap[period]) {
            frequencyMap[period]++;
        } else {
            frequencyMap[period] = 1;
        }
    });

    const frequencyArray = Object.keys(frequencyMap).map(key => ({
        period: parseFloat(key),
        students: frequencyMap[key]
    }));

    frequencyArray.sort((a, b) => a.period - b.period);

    return { minPeriod, maxPeriod, avgPeriod, medianPeriod, frequency: frequencyArray };
}



// Προσομοίωση
function simulateGraduation(courses, totalECTS) {
    let failedStudents = 0;
    let droppedOutStudents = 0;
    const graduationPeriods = [];
    const allStudentsData = []; // Αποθήκευση δεδομένων όλων των φοιτητών

    const nPlus2Enabled = document.getElementById('nPlus2Checkbox').checked;
    const totalStudentsInput = document.getElementById('totalStudentsInput');
    const totalStudents = parseInt(totalStudentsInput.value) || 2500;
    document.getElementById('chartContainer').style.display = 'block';
    document.getElementById('statsContainer').style.display = 'block';

    
    useProgressLogging = totalStudents === 1;
    
    if (useProgressLogging) {
         
       
        document.getElementById('logPanel').style.display = 'block';
        showStudentProgress('🚀 Ξεκινά προσομοίωση για 1 φοιτητή...');

    }
    else { 
        document.getElementById('logPanel').style.display = 'none';
    }
    
    

    log(`Προσομοίωση για ${totalStudents} φοιτητές`);
    for (let i = 0; i < totalStudents; i++) {
        this.log("Student #" + i);
       
        const student = new Student();
        let selCourses = selectOptCourses(student);
        courses = courses.concat(selCourses);
       
        log("Σύμφωνα με πιθανότητες αυτά τα επιλογής θα επιλέξω:" + selCourses.map(course => course.courseName).join(", "));
        log("Κατηγορίες Επιλογής:" + selCourses.map(course => course.category).join(", "));
        
        while (!student.hasGraduated(totalECTS, courses) && 
               (!nPlus2Enabled || student.semester <= 12) &&
               !student.hasDroppedOut) {
            log("⚡ " + student.semester+"ο Εξάμηνο ⚡" );
            student.enroll(courses);
            
            if (student.hasDroppedOut) {
                break;
            }
            
            student.semester++;
            student.ectsThisSemester = 0;
           
            log("✅✅Περασμένα μαθήματα:" + Array.from(student.passedCourses).join(", "));
            log("ECTS:" + calculatePassedECTS(student.passedCourses, courses));
        }
        
        if (student.hasDroppedOut) {
            droppedOutStudents++;
            log("Ο φοιτητής παράτησε");
        } else if ((student.semester < 14 && nPlus2Enabled && student.hasGraduated(totalECTS, courses)) || !nPlus2Enabled) {
            graduationPeriods.push((student.semester / 2) - 0.5  );
        } else {
            failedStudents++;
        }
        
        allStudentsData.push(student);
        courses = courses.filter(c => !selCourses.includes(c));
    }
    
    const top10Courses = findTop10TimeConsumingCourses(allStudentsData, courses, optCourses);
    displayTop10TimeConsumingCourses(top10Courses);
   
    
    const nPlus2FailedInfo = document.getElementById('nPlus2FailedInfo');
    if (nPlus2Enabled) {
        nPlus2FailedInfo.textContent = `Φοιτητές που δεν κατάφεραν να αποφοιτήσουν: ${failedStudents} από ${totalStudents}, Παρατήσανε: ${droppedOutStudents}`;
    } else {
        nPlus2FailedInfo.textContent = `Φοιτητές που παρατήσανε: ${droppedOutStudents} από ${totalStudents}`;
    }
   
    const stats = calculateStatistics(graduationPeriods);
    createFrequencyChart(stats.frequency, droppedOutStudents);
    
    return stats;
}
// Συνάρτηση για εύρεση των 10 μαθημάτων με τον περισσότερο χρόνο
function findTop10TimeConsumingCourses(allStudentsData, mandatoryCourses, optionalCourses) {
    const mandatoryCourseNames = mandatoryCourses.map(course => course.courseName);
    const optionalCourseNames = optionalCourses.map(course => course.courseName);
    
    const mandatoryTimeMap = {};
    const optionalTimeMap = {};
    
    allStudentsData.forEach(student => {
        student.courseAttempts.forEach((attempts, courseName) => {
            // Έλεγχος αν είναι υποχρεωτικό μάθημα
            if (mandatoryCourseNames.includes(courseName)) {
                if (!mandatoryTimeMap[courseName]) {
                    mandatoryTimeMap[courseName] = {
                        totalTime: 0,
                        totalStudents: 0,
                        averageTime: 0
                    };
                }
                mandatoryTimeMap[courseName].totalTime += attempts;
                mandatoryTimeMap[courseName].totalStudents++;
            }
            // Έλεγχος αν είναι μάθημα επιλογής
            else if (optionalCourseNames.includes(courseName)) {
                if (!optionalTimeMap[courseName]) {
                    optionalTimeMap[courseName] = {
                        totalTime: 0,
                        totalStudents: 0,
                        averageTime: 0
                    };
                }
                optionalTimeMap[courseName].totalTime += attempts;
                optionalTimeMap[courseName].totalStudents++;
            }
        });
    });
    
    // Υπολογισμός μέσου χρόνου και δημιουργία λιστών
    const processCourses = (timeMap) => {
        Object.keys(timeMap).forEach(courseName => {
            timeMap[courseName].averageTime = 
                timeMap[courseName].totalTime / timeMap[courseName].totalStudents;
        });
        
        const coursesArray = Object.keys(timeMap).map(courseName => ({
            courseName: courseName,
            averageTime: timeMap[courseName].averageTime,
            totalStudents: timeMap[courseName].totalStudents
        }));
        
        return coursesArray.sort((a, b) => b.averageTime - a.averageTime).slice(0, 10);
    };
    
    return {
        mandatory: processCourses(mandatoryTimeMap),
        optional: processCourses(optionalTimeMap)
    };
}
// Συνάρτηση για εμφάνιση των 10 μαθημάτων με τον περισσότερο χρόνο (και για τις δύο κατηγορίες)
function displayTop10TimeConsumingCourses(topCourses) {
    const container = document.getElementById('mostTimeConsumingCourse');
    
    if ((topCourses.mandatory && topCourses.mandatory.length > 0) || 
        (topCourses.optional && topCourses.optional.length > 0)) {
        
        let html = `
            <div class="top-courses-container">
            <h3>10 Πιο Δύσκολα Μαθήματα</h3>
        `;
    const totalStudentsInput = document.getElementById('totalStudentsInput');
    const totalStudents = parseInt(totalStudentsInput.value) || 2500;
        // Υποχρεωτικά Μαθήματα
        if (topCourses.mandatory && topCourses.mandatory.length > 0) {
            html += `
                <div class="courses-category">
                    <h4>Υποχρεωτικά Μαθήματα</h4>
                    <div class="top-courses-list">
            `;
            
            topCourses.mandatory.forEach((course, index) => {
                html += `
                    <div class="course-rank">
                        <span class="rank-number">${index + 1}.</span>
                        <span class="course-name">${course.courseName}</span>
                        <span class="course-stats">
                            Μέσος όρος: <strong>${course.averageTime.toFixed(2)}</strong> προσπάθειες
                            (${course.totalStudents} φοιτητές)
                        </span>
                    </div>
                `;
            });
            
            html += `</div></div>`;
        }
        
        // Μαθήματα Επιλογής
        if (topCourses.optional && topCourses.optional.length > 0) {
            html += `
                <div class="courses-category">
                    <h4>Μαθήματα Επιλογής</h4>
                    <div class="top-courses-list">
            `;
            
            topCourses.optional.forEach((course, index) => {
                html += `
                    <div class="course-rank">
                        <span class="rank-number">${index + 1}.</span>
                        <span class="course-name">${course.courseName}</span>
                        <span class="course-stats">
                            Μέσος όρος: <strong>${course.averageTime.toFixed(2)}</strong> προσπάθειες
                            (${course.totalStudents} φοιτητές)
                        </span>
                    </div>
                `;
            });
            
            html += `</div></div>`;
        }
        
        html += `</div>`;
        container.innerHTML = html;
    } else {
        container.innerHTML = `<p>Δεν βρέθηκαν δεδομένα για μαθήματα</p>`;
    }
}
//ΠΡΟΣΘΗΚΗ VALIDATION 
document.getElementById('totalStudentsInput').addEventListener('change', function() {
    let value = parseInt(this.value);
    
    if (isNaN(value) || value < 1) {
        this.value = 1;
        alert('Ο αριθμός φοιτητών πρέπει να είναι τουλάχιστον 1');
    } else if (value > 100000) {
        this.value = 100000;
        alert('Ο αριθμός φοιτητών δεν μπορεί να είναι μεγαλύτερος από 100,000');
    }
});


function showStudentProgress(message) {
    const logOutput = document.getElementById('logOutput');
    if (!logOutput) return;
    
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    logEntry.textContent = message;
    logOutput.appendChild(logEntry);
    logOutput.scrollTop = logOutput.scrollHeight;
    
   
}

//Εμφάνιση μηνύματος

function log(message) {
    if (useProgressLogging) {
        showStudentProgress(message);
    }
}
function createFrequencyChart(frequencyArray, droppedOutCount) {
    const ctx = document.getElementById('frequencyChart').getContext('2d');

    if (frequencyChart) {
        frequencyChart.destroy();
    }

    // Προετοιμασία δεδομένων για το γράφημα
    const labels = frequencyArray.map(item => item.period.toString());
    labels.push('Παράτησαν');
    
    const data = frequencyArray.map(item => item.students);
    data.push(droppedOutCount);

    frequencyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Αριθμός Φοιτητών',
                data: data,
                backgroundColor: labels.map((_, index) => 
                    index === labels.length - 1 ? 'rgba(255, 99, 132, 0.6)' : 'rgba(54, 162, 235, 0.6)'
                ),
                borderColor: labels.map((_, index) => 
                    index === labels.length - 1 ? 'rgba(255, 99, 132, 1)' : 'rgba(54, 162, 235, 1)'
                ),
                borderWidth: 1
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Αριθμός Φοιτητών'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Περίοδος Αποφοίτησης (έτη) / Παράτηση'
                    }
                }
            },
            plugins: {
                title: {
                    display: true,
                    text: 'Συχνότητα Αποφοίτησης ανά Περίοδο και Παρατήσεις'
                }
            }
        }
    });
}

// Εμφάνιση μαθημάτων με δυνατότητα επεξεργασίας
function renderCourses() {
    const coursesList = document.getElementById('coursesList');
    coursesList.innerHTML = '';
    

    courses.forEach((course, index) => {
        const courseDiv = document.createElement('div');
        courseDiv.className = 'course';

        const courseTitle = document.createElement('h3');
        courseTitle.textContent = `Μάθημα ${index + 1}: ${course.courseName}`;
        courseDiv.appendChild(courseTitle);

        addInputField(courseDiv, 'courseName', 'Όνομα Μαθήματος:', course.courseName, index, false);
        addInputField(courseDiv, 'ects', 'ECTS:', course.ects, index, false);
        addInputField(courseDiv, 'prerequisites', 'Προαπαιτούμενα με την εξής μορφή  OR [["csXXX"],["csXXX"]] και για το AND  [["csXXX,csXXX"]]', 
    course.prerequisites,index, false);
        addInputField(courseDiv, 'minYear', 'Ελάχιστο Έτος:', course.minYear, index, false);
        addInputField(courseDiv, 'fallSuccessRate', 'Success Rate (Fall):', course.fallSuccessRate, index, false);
        addInputField(courseDiv, 'springSuccessRate', 'Success Rate (Spring):', course.springSuccessRate, index, false);
        addInputField(courseDiv, 'septemberSucessRate', 'Success Rate (Σεπτέμβριος):', course.septemberSucessRate, index, false);
        addInputField(courseDiv, 'semesters', 'Εξάμηνα (χωρίστε με ", "):', course.semesters, index, false);
        addInputField(courseDiv, 'emvolimi', 'Εμβόλιμο (true/false):', course.emvolimi, index, false);
        addInputField(courseDiv, 'emvolimiSuccessRate', 'Success Rate (Εμβόλιμο):', course.emvolimiSuccessRate, index, false);

        coursesList.appendChild(courseDiv);
    });

    optCourses.forEach((course, index) => {
        const courseDiv = document.createElement('div');
        courseDiv.className = 'course';

        const courseTitle = document.createElement('h3');
        courseTitle.textContent = `Επιλογής Μάθημα ${index + 1}: ${course.courseName}`;
        courseDiv.appendChild(courseTitle);

        addInputField(courseDiv, 'courseName', 'Όνομα Μαθήματος:', course.courseName, index, true);
        addInputField(courseDiv, 'ects', 'ECTS:', course.ects, index, true);
        addInputField(courseDiv, 'category', 'Category:', course.category, index, true);
        addInputField(courseDiv, 'prerequisites', 'Προαπαιτούμενα με την εξής μορφή  OR [["csXXX"],["csXXX"]] και για το AND  [["csXXX,csXXX"]]', 
     course.prerequisites, 
    index, false);
        addInputField(courseDiv, 'minYear', 'Ελάχιστο Έτος:', course.minYear, index, true);
        addInputField(courseDiv, 'fallSuccessRate', 'Success Rate (Fall):', course.fallSuccessRate, index, true);
        addInputField(courseDiv, 'springSuccessRate', 'Success Rate (Spring):', course.springSuccessRate, index, true);
        addInputField(courseDiv, 'septemberSucessRate', 'Success Rate (Σεπτέμβριος):', course.septemberSucessRate, index, true);
        addInputField(courseDiv, 'semesters', 'Εξάμηνα (χωρίστε με ", "):', 
     course.semesters, 
    index, false);
        addInputField(courseDiv, 'emvolimi', 'Εμβόλιμο (true/false):', course.emvolimi, index, true);
        addInputField(courseDiv, 'emvolimiSuccessRate', 'Success Rate (Εμβόλιμο):', course.emvolimiSuccessRate, index, true);
        addInputField(courseDiv, 'possibility', 'Πιθανότητα(να το πάρεις):', course.possibility, index, true);

        coursesList.appendChild(courseDiv);
    });
}
// Προσθήκη πεδίου εισαγωγής
function addInputField(container, fieldName, label, value, index, isOpt) {
   
    const labelElement = document.createElement('label');
    labelElement.textContent = label;
    container.appendChild(labelElement);

    const input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    container.appendChild(input);

    input.addEventListener('change', () => {
        
        const targetArray = isOpt ? optCourses : courses;
        
        if (fieldName === 'prerequisites') {
            // Μετατροπή του string πίσω σε πίνακα
            targetArray[index][fieldName] = input.value;
         
        } else if (fieldName === 'semesters') {
               
             targetArray[index][fieldName] = input.value;
        } else if (fieldName === 'emvolimi') {
            targetArray[index][fieldName] = input.value === 'true';
        } else if (fieldName === 'ects' || fieldName === 'minYear' || fieldName === 'fallSuccessRate' || 
                   fieldName === 'springSuccessRate' || fieldName === 'septemberSucessRate' || 
                   fieldName === 'emvolimiSuccessRate' || fieldName === 'possibility') {
                    
                    
            targetArray[index][fieldName] = parseFloat(input.value);
        } else {
            targetArray[index][fieldName] = input.value;
            
            
        }

        console.table(targetArray);
      
        
    });
}
// 🔹Μαζική Εφαρμογή success rate
document.getElementById('applySuccessRatesBtn').addEventListener('click', () => {
    const mandatoryRate = parseFloat(document.getElementById('mandatorySuccessRate').value);
    const optionalRate = parseFloat(document.getElementById('optionalSuccessRate').value);

    if (isNaN(mandatoryRate) || isNaN(optionalRate) ||
        mandatoryRate < 0 || mandatoryRate > 1 ||
        optionalRate < 0 || optionalRate > 1) {
        alert("Οι τιμές πρέπει να είναι μεταξύ 0 και 1 (π.χ. 0.9 ή 0.75)");
        return;
    }

    // 🔸 Εφαρμογή για υποχρεωτικά μαθήματα
    courses.forEach(course => {
       
        // Μηδενίζουμε πάντα Σεπτέμβρη & Εμβόλιμη
        course.septemberSucessRate = 0;
        if (course.emvolimi) course.emvolimiSuccessRate = 0;


// Αν έχει και fall και spring (π.χ. αναφέρεται “fall/spring”)
        if ((course.semesters && course.semesters.toLowerCase().includes('fall') &&
            course.semesters.toLowerCase().includes('spring')) || course.semesters.toLowerCase().includes('both')) {
            course.fallSuccessRate = mandatoryRate;
            course.springSuccessRate = mandatoryRate;
        }


        // Αν το μάθημα είναι φθινοπωρινό
        else if (course.semesters &&  course.semesters.toLowerCase().includes('fall')) {
           
            course.fallSuccessRate = mandatoryRate;
            
        }

        // Αν είναι εαρινό
        else if (course.semesters && course.semesters.toLowerCase().includes('spring')) {
            course.springSuccessRate = mandatoryRate;
        }

        
    });

    // 🔸 Εφαρμογή για επιλογής μαθήματα
    optCourses.forEach(course => {
        course.septemberSucessRate = 0;
        if (course.emvolimi) course.emvolimiSuccessRate = 0;

        if (course.semesters && course.semesters.toLowerCase().includes('fall')) {
            
            course.fallSuccessRate = optionalRate;
        }

        if (course.semesters && course.semesters.toLowerCase().includes('spring')) {
            course.springSuccessRate = optionalRate;
        }

        if (course.semesters && course.semesters.toLowerCase().includes('fall') &&
            course.semesters.toLowerCase().includes('spring')) {
            course.fallSuccessRate = optionalRate;
            course.springSuccessRate = optionalRate;
        }
    });

    renderCourses();
    alert(`✅ Εφαρμόστηκαν Success Rates ανά εξάμηνο:
Υποχρεωτικά: ${mandatoryRate}
Επιλογής: ${optionalRate}
(Σεπτέμβριος & Εμβόλιμη = 0)`);
});

document.getElementById('runButton').addEventListener('click', function () {
    // Έλεγχος αν έχουν φορτωθεί τα courses
    if (courses.length === 0) {
        alert("Παρακαλώ φορτώστε πρώτα τα αρχεία CSV πριν από την προσομοίωση.");
        return;
    }


    const button = this;
    button.classList.add('loading');
     if (useProgressLogging) {
        const logOutput = document.getElementById('logOutput');
        if (logOutput) {
            logOutput.innerHTML = '';  // Καθαρισμός όλων των logs
        }
    }
    setTimeout(() => {
      

        try {
            const stats = simulateGraduation(courses, 240);
           

            document.getElementById('minPeriod').textContent = `Ελάχιστος Χρόνος Αποφοίτησης: ${stats.minPeriod}${typeof stats.minPeriod === 'number' ? ' έτη' : ''}`;
            document.getElementById('maxPeriod').textContent = `Μέγιστος Χρόνος Αποφοίτησης: ${stats.maxPeriod}${typeof stats.maxPeriod === 'number' ? ' έτη' : ''}`;
            document.getElementById('avgPeriod').textContent = `Μέσος Χρόνος Αποφοίτησης: ${typeof stats.avgPeriod === 'number' ? stats.avgPeriod.toFixed(2) + ' έτη' : stats.avgPeriod}`;
            document.getElementById('medianPeriod').textContent = `Διάμεσος Χρόνος Αποφοίτησης: ${stats.medianPeriod}${typeof stats.medianPeriod === 'number' ? ' έτη' : ''}`;
        } catch (error) {
            console.error("Σφάλμα κατά την προσομοίωση:", error);
        } finally {
            button.classList.remove('loading');
        }
    }, 0);
});

