import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import List "mo:core/List";
import Iter "mo:core/Iter";
import Time "mo:core/Time";
import Array "mo:core/Array";
import Char "mo:core/Char";
import Principal "mo:core/Principal";

import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  type AddonId = Nat;
  type AuthorId = Nat;
  type AddonSlug = Text;

  public type AddonStatus = {
    #pending;
    #approved;
    #draft;
    #rejected : Text;
  };

  public type DownloadType = {
    #directFile;
    #externalLink;
  };

  public type Addon = {
    id : AddonId;
    slug : AddonSlug;
    title : Text;
    description : Text;
    categories : [Text];
    tags : [Text];
    authorId : AuthorId;
    downloadCount : Nat;
    rating : ?Nat;
    featured : Bool;
    status : AddonStatus;
    downloadType : DownloadType;
    downloadLink : ?Text;
    directDownloadRef : ?Storage.ExternalBlob;
    thumbnail : ?Storage.ExternalBlob;
    thumbnailUrl : ?Text;
    screenshots : [Storage.ExternalBlob];
    isHidden : Bool;
    pendingReview : Bool;
  };

  public type Version = {
    addonId : AddonId;
    versionString : Text;
    fileUrl : Text;
    fileSize : Nat;
    mcVersion : Text;
    changelog : Text;
    createdAt : Time.Time;
  };

  public type Author = {
    id : AuthorId;
    username : Text;
    bio : Text;
    avatarUrl : Text;
    socialLinks : [(Text, Text)];
    verified : Bool;
    principal : Principal;
  };

  public type Comment = {
    id : Nat;
    addonId : AddonId;
    authorId : AuthorId;
    body : Text;
    rating : ?Nat;
    createdAt : Time.Time;
  };

  public type Download = {
    id : Nat;
    addonId : AddonId;
    timestamp : Time.Time;
  };

  public type UserProfile = {
    username : Text;
    bio : Text;
    avatarUrl : Text;
    profilePicture : ?Storage.ExternalBlob;
  };

  public type PlatformStats = {
    totalAddons : Nat;
    totalDownloads : Nat;
    totalUniqueAuthors : Nat;
  };

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  let addons = Map.empty<AddonId, Addon>();
  let authors = Map.empty<AuthorId, Author>();
  let comments = Map.empty<Nat, Comment>();
  let versions = Map.empty<AddonId, List.List<Version>>();
  let downloads = Map.empty<Nat, Download>();
  let slugToAddonId = Map.empty<Text, AddonId>();
  let authorPrincipals = Map.empty<Principal, AuthorId>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let followedAuthors = Map.empty<Principal, List.List<AuthorId>>();

  var nextAddonId = 1;
  var nextCommentId = 1;
  var nextDownloadId = 1;
  var nextAuthorId = 1;

  // New Role-based Access Control
  let PLATFORM_OWNER = Principal.fromText("qrmvs-h4de5-bfjkl-ygzfk-fz5nv-erscg-vhz2v-laitz-6cffo-ulcu6-dae");
  func isPlatformOwner(p : Principal) : Bool { p == PLATFORM_OWNER };
  var admin : ?Principal = null;

  // ── User Profile Functions ──────────────────────────────────────────────────

  public shared ({ caller }) func createUserWithUsername(username : Text) : async () {
    checkUser(caller);
    checkUsername(username);

    switch (userProfiles.get(caller)) {
      case (null) {
        let newProfile = {
          username;
          bio = "";
          avatarUrl = "";
          profilePicture = null : ?Storage.ExternalBlob;
        };
        userProfiles.add(caller, newProfile);
      };
      case (?existing) {
        let updated = { existing with username };
        userProfiles.add(caller, updated);
      };
    };
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    checkUser(caller);
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only use this function on your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    checkUser(caller);
    userProfiles.add(caller, profile);
  };

  public shared ({ caller }) func updateProfilePicture(blob : Storage.ExternalBlob) : async () {
    checkUser(caller);
    switch (userProfiles.get(caller)) {
      case (?existing) {
        let updated = { existing with profilePicture = ?blob };
        userProfiles.add(caller, updated);
      };
      case (null) {
        Runtime.trap("Profile not found");
      };
    };
  };

  public shared ({ caller }) func changeUsername(newUsername : Text) : async () {
    checkUser(caller);
    checkUsername(newUsername);

    switch (userProfiles.get(caller)) {
      case (?existing) {
        let updated = { existing with username = newUsername };
        userProfiles.add(caller, updated);
      };
      case (null) {
        Runtime.trap("Profile not found");
      };
    };
  };

  public shared ({ caller }) func claimAdmin() : async () {
    checkUser(caller);

    switch (admin) {
      case (null) {
        admin := ?caller;
        AccessControl.assignRole(accessControlState, caller, caller, #admin);
      };
      case (?_) {
        Runtime.trap("Admin already claimed");
      };
    };
  };

  // ── Addon Queries (public, no auth required) ───────────────────────────────

  public query func getAddons() : async [Addon] {
    let allAddons = addons.values().toArray();
    allAddons.filter(
      func(a) {
        switch (a.status) {
          case (#approved) { return not a.isHidden };
          case (#pending) { return false };
          case (#draft) { return false };
          case (#rejected _) { return false };
        };
      }
    );
  };

  public query ({ caller }) func getAllAddons() : async [Addon] {
    checkAdmin(caller);
    addons.values().toArray();
  };

  public query func getAddon(slug : Text) : async Addon {
    switch (slugToAddonId.get(slug)) {
      case (?id) {
        switch (addons.get(id)) {
          case (?addon) { addon };
          case (null) { Runtime.trap("Addon not found") };
        };
      };
      case (null) { Runtime.trap("Addon not found") };
    };
  };

  public query func getFeaturedAddons() : async [Addon] {
    let all = addons.values().toArray();
    all.filter(func(a) { a.featured and a.status == #approved });
  };

  public query func searchAddons(searchText : Text) : async [Addon] {
    let lower = searchText.toLower();
    let filtered = addons.values().toArray().filter(
      func(a) {
        switch (a.status) {
          case (#approved) {
            return not a.isHidden;
          };
          case (#pending) { return false };
          case (#draft) { return false };
          case (#rejected _) { return false };
        };
      }
    );

    filtered.filter(
      func(a) {
        a.title.toLower().contains(#text lower) or
        a.description.toLower().contains(#text lower) or
        a.tags.any(func(t) { t.toLower().contains(#text lower) }) or
        a.categories.any(func(c) { c.toLower().contains(#text lower) });
      }
    );
  };

  public query ({ caller }) func getCallerAuthorAddons() : async [Addon] {
    checkUser(caller);
    let authorId = switch (authorPrincipals.get(caller)) {
      case (?id) { id };
      case (null) { Runtime.trap("Author not found for current user") };
    };
    let all = addons.values().toArray();
    all.filter(func(a) { a.authorId == authorId });
  };

  public query func getAuthorAddons(authorId : AuthorId) : async [Addon] {
    let all = addons.values().toArray();
    all.filter(func(a) { a.authorId == authorId });
  };

  // ── Author Operations ─────────────────────────────────────────────────

  func ensureAuthorExists(caller : Principal) : AuthorId {
    switch (authorPrincipals.get(caller)) {
      case (?id) { id };
      case (null) {
        let id = nextAuthorId;
        nextAuthorId += 1;

        let author = {
          id;
          username = "Anonymous";
          bio = "";
          avatarUrl = "";
          socialLinks = [];
          verified = false;
          principal = caller;
        };

        authors.add(id, author);
        authorPrincipals.add(caller, id);
        id;
      };
    };
  };

  public shared ({ caller }) func registerAuthor(username : Text, bio : Text) : async AuthorId {
    checkUser(caller);

    switch (authorPrincipals.get(caller)) {
      case (?existingId) {
        let existing = switch (authors.get(existingId)) {
          case (?a) { a };
          case (null) { Runtime.trap("Author record inconsistency") };
        };
        let updated = {
          id = existing.id;
          username;
          bio;
          avatarUrl = existing.avatarUrl;
          socialLinks = existing.socialLinks;
          verified = existing.verified;
          principal = existing.principal;
        };
        authors.add(existingId, updated);
        existingId;
      };
      case (null) {
        let id = nextAuthorId;
        nextAuthorId += 1;

        let author = {
          id;
          username;
          bio;
          avatarUrl = "";
          socialLinks = [];
          verified = false;
          principal = caller;
        };

        authors.add(id, author);
        authorPrincipals.add(caller, id);
        id;
      };
    };
  };

  public query func getAuthor(id : AuthorId) : async Author {
    switch (authors.get(id)) {
      case (?author) { author };
      case (null) { Runtime.trap("Author not found") };
    };
  };

  // ── Addon Submission & Update ────────────────────────────────────────

  public shared ({ caller }) func submitAddon(
    title : Text,
    description : Text,
    categories : [Text],
    tags : [Text],
    downloadType : DownloadType,
    downloadLink : ?Text,
    directDownloadRef : ?Storage.ExternalBlob,
    thumbnail : ?Storage.ExternalBlob,
    thumbnailUrl : ?Text,
    screenshots : [Storage.ExternalBlob],
  ) : async AddonId {
    checkUser(caller);

    let authorId = ensureAuthorExists(caller);

    let id = nextAddonId;
    nextAddonId += 1;

    let slug = title # "-" # id.toText();

    let addon = {
      id;
      slug;
      title;
      description;
      categories;
      tags;
      authorId;
      downloadCount = 0;
      rating = null;
      featured = false;
      status = #draft;
      downloadType;
      downloadLink;
      directDownloadRef;
      thumbnail;
      thumbnailUrl;
      screenshots;
      isHidden = false;
      pendingReview = false;
    };

    addons.add(id, addon);
    slugToAddonId.add(addon.slug, id);

    id;
  };

  public shared ({ caller }) func updateAddon(
    id : AddonId,
    title : Text,
    description : Text,
    categories : [Text],
    tags : [Text],
    downloadType : DownloadType,
    downloadLink : ?Text,
    directDownloadRef : ?Storage.ExternalBlob,
    thumbnail : ?Storage.ExternalBlob,
    thumbnailUrl : ?Text,
    screenshots : [Storage.ExternalBlob],
  ) : async () {
    checkUser(caller);

    let addon = switch (addons.get(id)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let isOwner = switch (authorPrincipals.get(caller)) {
      case (?authorId) { authorId == addon.authorId };
      case (null) { false };
    };

    if (not isOwner and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the addon author or an admin can update this addon");
    };

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title;
      description;
      categories;
      tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount;
      rating = addon.rating;
      featured = addon.featured;
      status = addon.status;
      downloadType;
      downloadLink;
      directDownloadRef;
      thumbnail;
      thumbnailUrl;
      screenshots;
      isHidden = addon.isHidden;
      pendingReview = addon.pendingReview;
    };

    addons.add(id, updated);
  };

  public shared ({ caller }) func publishAddon(id : AddonId) : async () {
    checkUser(caller);

    let addon = switch (addons.get(id)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let isOwner = switch (authorPrincipals.get(caller)) {
      case (?authorId) { authorId == addon.authorId };
      case (null) { false };
    };
    if (not isOwner and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the addon author or an admin can publish this addon");
    };

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title = addon.title;
      description = addon.description;
      categories = addon.categories;
      tags = addon.tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount;
      rating = addon.rating;
      featured = addon.featured;
      status = #pending;
      downloadType = addon.downloadType;
      downloadLink = addon.downloadLink;
      directDownloadRef = addon.directDownloadRef;
      thumbnail = addon.thumbnail;
      thumbnailUrl = addon.thumbnailUrl;
      screenshots = addon.screenshots;
      isHidden = addon.isHidden;
      pendingReview = addon.pendingReview;
    };

    addons.add(id, updated);
  };

  public shared ({ caller }) func setDraft(id : AddonId) : async () {
    checkUser(caller);

    let addon = switch (addons.get(id)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let isOwner = switch (authorPrincipals.get(caller)) {
      case (?authorId) { authorId == addon.authorId };
      case (null) { false };
    };
    if (not isOwner and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the addon author or an admin can save this draft");
    };

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title = addon.title;
      description = addon.description;
      categories = addon.categories;
      tags = addon.tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount;
      rating = addon.rating;
      featured = addon.featured;
      status = #draft;
      downloadType = addon.downloadType;
      downloadLink = addon.downloadLink;
      directDownloadRef = addon.directDownloadRef;
      thumbnail = addon.thumbnail;
      thumbnailUrl = addon.thumbnailUrl;
      screenshots = addon.screenshots;
      isHidden = addon.isHidden;
      pendingReview = addon.pendingReview;
    };

    addons.add(id, updated);
  };

  public shared ({ caller }) func approveAddon(id : AddonId) : async () {
    checkAdmin(caller);

    let addon = switch (addons.get(id)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title = addon.title;
      description = addon.description;
      categories = addon.categories;
      tags = addon.tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount;
      rating = addon.rating;
      featured = addon.featured;
      status = #approved;
      downloadType = addon.downloadType;
      downloadLink = addon.downloadLink;
      directDownloadRef = addon.directDownloadRef;
      thumbnail = addon.thumbnail;
      thumbnailUrl = addon.thumbnailUrl;
      screenshots = addon.screenshots;
      isHidden = addon.isHidden;
      pendingReview = false;
    };

    addons.add(id, updated);
  };

  public shared ({ caller }) func rejectAddon(id : AddonId, reason : Text) : async () {
    checkAdmin(caller);

    let addon = switch (addons.get(id)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title = addon.title;
      description = addon.description;
      categories = addon.categories;
      tags = addon.tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount;
      rating = addon.rating;
      featured = addon.featured;
      status = #rejected reason;
      downloadType = addon.downloadType;
      downloadLink = addon.downloadLink;
      directDownloadRef = addon.directDownloadRef;
      thumbnail = addon.thumbnail;
      thumbnailUrl = addon.thumbnailUrl;
      screenshots = addon.screenshots;
      isHidden = addon.isHidden;
      pendingReview = addon.pendingReview;
    };

    addons.add(id, updated);
  };

  public shared ({ caller }) func terminateAddon(id : AddonId) : async () {
    checkAdmin(caller);
    switch (addons.get(id)) {
      case (?addon) { addons.remove(id); slugToAddonId.remove(addon.slug) };
      case (null) { Runtime.trap("Addon not found") };
    };
  };

  public shared ({ caller }) func hideAddon(id : AddonId) : async () {
    checkAdmin(caller);
    switch (addons.get(id)) {
      case (?addon) {
        let updated = { addon with isHidden = true };
        addons.add(id, updated);
      };
      case (null) { Runtime.trap("Addon not found") };
    };
  };

  public shared ({ caller }) func unhideAddon(id : AddonId) : async () {
    checkAdmin(caller);
    switch (addons.get(id)) {
      case (?addon) {
        let updated = { addon with isHidden = false };
        addons.add(id, updated);
      };
      case (null) { Runtime.trap("Addon not found") };
    };
  };

  public shared ({ caller }) func setFeatured(id : AddonId, featured : Bool) : async () {
    checkAdmin(caller);

    let addon = switch (addons.get(id)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title = addon.title;
      description = addon.description;
      categories = addon.categories;
      tags = addon.tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount;
      rating = addon.rating;
      featured;
      status = addon.status;
      downloadType = addon.downloadType;
      downloadLink = addon.downloadLink;
      directDownloadRef = addon.directDownloadRef;
      thumbnail = addon.thumbnail;
      thumbnailUrl = addon.thumbnailUrl;
      screenshots = addon.screenshots;
      isHidden = addon.isHidden;
      pendingReview = addon.pendingReview;
    };

    addons.add(id, updated);
  };

  // ── Version Management ────────────────────────────────────────

  public shared ({ caller }) func addVersion(
    addonId : AddonId,
    versionString : Text,
    fileUrl : Text,
    fileSize : Nat,
    mcVersion : Text,
    changelog : Text,
  ) : async () {
    checkUser(caller);

    let addon = switch (addons.get(addonId)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let isOwner = switch (authorPrincipals.get(caller)) {
      case (?authorId) { authorId == addon.authorId };
      case (null) { false };
    };
    if (not isOwner and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the addon author or an admin can add versions");
    };

    let version = {
      addonId;
      versionString;
      fileUrl;
      fileSize;
      mcVersion;
      changelog;
      createdAt = Time.now();
    };

    let versionList = switch (versions.get(addonId)) {
      case (?list) { list };
      case (null) { List.empty<Version>() };
    };

    versionList.add(version);
    versions.add(addonId, versionList);

    // Mark the addon as pending review for moderation
    let updatedAddon = { addon with pendingReview = true };
    addons.add(addonId, updatedAddon);
  };

  public query func getVersions(addonId : AddonId) : async [Version] {
    switch (versions.get(addonId)) {
      case (?list) { list.toArray() };
      case (null) { [] };
    };
  };

  // ── Comments ─────────────────────────────────────────────

  public shared ({ caller }) func submitComment(addonId : AddonId, body : Text, rating : ?Nat) : async Nat {
    checkUser(caller);

    let authorId = ensureAuthorExists(caller);

    switch (addons.get(addonId)) {
      case (null) { Runtime.trap("Addon not found") };
      case (_) {};
    };

    let id = nextCommentId;
    nextCommentId += 1;

    let comment = {
      id;
      addonId;
      authorId;
      body;
      rating;
      createdAt = Time.now();
    };

    comments.add(id, comment);
    id;
  };

  public query func getComments(addonId : AddonId) : async [Comment] {
    let all = comments.values().toArray();
    all.filter(func(c) { c.addonId == addonId });
  };

  public shared ({ caller }) func deleteComment(commentId : Nat) : async () {
    checkUser(caller);

    let comment = switch (comments.get(commentId)) {
      case (?c) { c };
      case (null) { Runtime.trap("Comment not found") };
    };

    let isOwner = switch (authorPrincipals.get(caller)) {
      case (?authorId) { authorId == comment.authorId };
      case (null) { false };
    };
    if (not isOwner and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the comment author or an admin can delete this comment");
    };

    comments.remove(commentId);
  };

  // ── Downloads ─────────────────────────────────────────────────

  // No auth required — anyone (including guests) can trigger a download count
  public shared func incrementDownload(addonId : AddonId) : async () {
    let addon = switch (addons.get(addonId)) {
      case (?a) { a };
      case (null) { Runtime.trap("Addon not found") };
    };

    let id = nextDownloadId;
    nextDownloadId += 1;

    let download = {
      id;
      addonId;
      timestamp = Time.now();
    };

    downloads.add(id, download);

    let updated = {
      id = addon.id;
      slug = addon.slug;
      title = addon.title;
      description = addon.description;
      categories = addon.categories;
      tags = addon.tags;
      authorId = addon.authorId;
      downloadCount = addon.downloadCount + 1;
      rating = addon.rating;
      featured = addon.featured;
      status = addon.status;
      downloadType = addon.downloadType;
      downloadLink = addon.downloadLink;
      directDownloadRef = addon.directDownloadRef;
      thumbnail = addon.thumbnail;
      thumbnailUrl = addon.thumbnailUrl;
      screenshots = addon.screenshots;
      isHidden = addon.isHidden;
      pendingReview = addon.pendingReview;
    };

    addons.add(addonId, updated);
  };

  // ── Follow Author ─────────────────────────────────────────

  public shared ({ caller }) func followAuthor(authorId : AuthorId) : async () {
    checkUser(caller);

    switch (authors.get(authorId)) {
      case (null) { Runtime.trap("Author not found") };
      case (_) {};
    };

    let currentFollows = switch (followedAuthors.get(caller)) {
      case (?list) { list };
      case (null) { List.empty<AuthorId>() };
    };

    currentFollows.add(authorId);
    followedAuthors.add(caller, currentFollows);
  };

  public query ({ caller }) func getFollowedAuthors() : async [AuthorId] {
    checkUser(caller);
    switch (followedAuthors.get(caller)) {
      case (?list) { list.toArray() };
      case (null) { [] };
    };
  };

  // ── Moderation Queue (admin only) ─────────────────────────────────────────

  public query ({ caller }) func getModerationQueue() : async [Addon] {
    checkAdmin(caller);

    let all = addons.values().toArray();
    all.filter(func(a) { a.status == #pending });
  };

  // ── Platform Stats ────────────────────────────────────────────────────────

  public query func getPlatformStats() : async PlatformStats {
    var totalAddons = 0;
    var totalDownloads = 0;
    let authorIds = Map.empty<AuthorId, ()>();

    for ((_, addon) in addons.entries()) {
      switch (addon.status) {
        case (#approved) {
          totalAddons += 1;
          totalDownloads += addon.downloadCount;
          authorIds.add(addon.authorId, ());
        };
        case (_) {};
      };
    };

    {
      totalAddons;
      totalDownloads;
      totalUniqueAuthors = authorIds.size();
    };
  };

  // ── Helper Methods ─────────────────────────────────────────

  func checkUser(caller : Principal) {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access this functionality");
    };
  };

  func checkAdmin(caller : Principal) {
    if (not (isPlatformOwner(caller) or AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins or the platform owner can access this functionality");
    };
  };

  func checkUsername(username : Text) {
    let length = username.size();
    if (length < 3 or length > 20) {
      Runtime.trap("Username must be between 3 and 20 characters");
    };

    let valid = username.chars().all(
      func(c) {
        isAlphanumeric(c) or c == '_' or c == '-';
      }
    );

    if (not valid) {
      Runtime.trap("Usernames can only contain alphanumeric characters, underscores, and hyphens");
    };
  };

  func isAlphanumeric(c : Char) : Bool {
    let code = c.toNat32();
    // Numbers 0-9
    if (code >= 48 and code <= 57) { return true };
    // Capital letters A-Z
    if (code >= 65 and code <= 90) { return true };
    // Lowercase letters a-z
    if (code >= 97 and code <= 122) { return true };
    false;
  };
};
