const {spawnSync}=require('node:child_process');const path=require('node:path');
const windows=process.platform==='win32';const result=spawnSync(windows?'gradlew.bat':'./gradlew',['assembleDebug','testDebugUnitTest','lintDebug','assembleDebugAndroidTest'],{cwd:path.join(__dirname,'../android'),stdio:'inherit',shell:windows});process.exit(result.status??1);
