using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;
using System.IO;

namespace Usual.Editor {
    static class PlaytestBuild {
        [MenuItem("The Usual/Build Android playtest")]
        public static void Android() {
            if (!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Android,BuildTarget.Android))
                throw new UnityEditor.Build.BuildFailedException("Install Android Build Support from Unity Hub first.");
            if (EditorUserBuildSettings.activeBuildTarget!=BuildTarget.Android)
                throw new UnityEditor.Build.BuildFailedException("Switch to Android in File > Build Profiles and run this command again.");
            Directory.CreateDirectory("Builds");
            bool bundle=EditorUserBuildSettings.buildAppBundle;
            bool internet=PlayerSettings.Android.forceInternetPermission;
            var cleartext=PlayerSettings.insecureHttpOption;
            try {
                PlayerSettings.Android.forceInternetPermission=true;
                PlayerSettings.insecureHttpOption=InsecureHttpOption.DevelopmentOnly;
                EditorUserBuildSettings.buildAppBundle=false;
                var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
                    scenes=new[]{"Assets/Scenes/Rooftop.unity"},
                    locationPathName="Builds/TheUsualUnity.apk",
                    target=BuildTarget.Android,
                    options=BuildOptions.Development
                });
                if(report.summary.result!=BuildResult.Succeeded)
                    throw new UnityEditor.Build.BuildFailedException("Android build failed. Check the Console.");
                Debug.Log("Built "+report.summary.outputPath);
            } finally {
                EditorUserBuildSettings.buildAppBundle=bundle;
                PlayerSettings.Android.forceInternetPermission=internet;
                PlayerSettings.insecureHttpOption=cleartext;
            }
        }
    }
}
