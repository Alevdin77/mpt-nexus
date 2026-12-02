@ECHO OFF
SETLOCAL
SET "BASE_DIR=%~dp0"
java -classpath "%BASE_DIR%.mvn\wrapper\maven-wrapper.jar" "-Dmaven.multiModuleProjectDirectory=%BASE_DIR%." org.apache.maven.wrapper.MavenWrapperMain %*
SET "EXIT_CODE=%ERRORLEVEL%"
ENDLOCAL & EXIT /B %EXIT_CODE%
