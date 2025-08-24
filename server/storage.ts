import {
  users,
  friendships,
  posts,
  postLikes,
  comments,
  messages,
  calls,
  notifications,
  type User,
  type UpsertUser,
  type InsertFriendship,
  type Friendship,
  type InsertPost,
  type Post,
  type InsertMessage,
  type Message,
  type InsertCall,
  type Call,
  type InsertNotification,
  type Notification,
  type PostLike,
  type Comment,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, sql, not, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  searchUsers(query: string, currentUserId: string): Promise<User[]>;
  banUser(userId: string): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Friend operations
  sendFriendRequest(requesterId: string, addresseeId: string): Promise<Friendship>;
  acceptFriendRequest(friendshipId: string): Promise<void>;
  rejectFriendRequest(friendshipId: string): Promise<void>;
  getFriendRequests(userId: string): Promise<Friendship[]>;
  getFriends(userId: string): Promise<User[]>;
  areFriends(userId1: string, userId2: string): Promise<boolean>;
  getFriendSuggestions(userId: string): Promise<User[]>;
  removeFriend(userId1: string, userId2: string): Promise<void>;

  // Post operations
  createPost(post: InsertPost): Promise<Post>;
  getPosts(userId?: string): Promise<any[]>;
  likePost(postId: string, userId: string): Promise<void>;
  unlikePost(postId: string, userId: string): Promise<void>;
  addComment(postId: string, authorId: string, content: string): Promise<Comment>;
  getComments(postId: string): Promise<Comment[]>;
  deletePost(postId: string): Promise<void>;

  // Message operations
  sendMessage(message: InsertMessage): Promise<Message>;
  getMessages(userId1: string, userId2: string): Promise<Message[]>;
  markMessagesAsRead(senderId: string, receiverId: string): Promise<void>;
  getUnreadMessageCount(userId: string): Promise<number>;
  getConversations(userId: string): Promise<any[]>;

  // Call operations
  createCall(call: InsertCall): Promise<Call>;
  endCall(callId: string, duration: number): Promise<void>;
  getCallHistory(userId: string): Promise<Call[]>;

  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<void>;
  getUnreadNotificationCount(userId: string): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async searchUsers(query: string, currentUserId: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(
        and(
          not(eq(users.id, currentUserId)),
          not(eq(users.isBanned, true)),
          or(
            sql`${users.firstName} ILIKE ${'%' + query + '%'}`,
            sql`${users.lastName} ILIKE ${'%' + query + '%'}`,
            sql`${users.username} ILIKE ${'%' + query + '%'}`
          )
        )
      )
      .limit(20);
  }

  async banUser(userId: string): Promise<void> {
    await db
      .update(users)
      .set({ isBanned: true, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Friend operations
  async sendFriendRequest(requesterId: string, addresseeId: string): Promise<Friendship> {
    const [friendship] = await db
      .insert(friendships)
      .values({ requesterId, addresseeId, status: "pending" })
      .returning();
    return friendship;
  }

  async acceptFriendRequest(friendshipId: string): Promise<void> {
    await db
      .update(friendships)
      .set({ status: "accepted", updatedAt: new Date() })
      .where(eq(friendships.id, friendshipId));
  }

  async rejectFriendRequest(friendshipId: string): Promise<void> {
    await db
      .update(friendships)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(friendships.id, friendshipId));
  }

  async getFriendRequests(userId: string): Promise<Friendship[]> {
    return await db
      .select({
        id: friendships.id,
        requesterId: friendships.requesterId,
        addresseeId: friendships.addresseeId,
        status: friendships.status,
        createdAt: friendships.createdAt,
        updatedAt: friendships.updatedAt,
        requester: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          username: users.username,
          profileImageUrl: users.profileImageUrl,
        },
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.requesterId, users.id))
      .where(
        and(
          eq(friendships.addresseeId, userId),
          eq(friendships.status, "pending")
        )
      );
  }

  async getFriends(userId: string): Promise<User[]> {
    const friendships1 = await db
      .select({
        user: users,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.addresseeId, users.id))
      .where(
        and(
          eq(friendships.requesterId, userId),
          eq(friendships.status, "accepted")
        )
      );

    const friendships2 = await db
      .select({
        user: users,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.requesterId, users.id))
      .where(
        and(
          eq(friendships.addresseeId, userId),
          eq(friendships.status, "accepted")
        )
      );

    return [...friendships1.map(f => f.user), ...friendships2.map(f => f.user)];
  }

  async areFriends(userId1: string, userId2: string): Promise<boolean> {
    const [friendship] = await db
      .select()
      .from(friendships)
      .where(
        and(
          or(
            and(eq(friendships.requesterId, userId1), eq(friendships.addresseeId, userId2)),
            and(eq(friendships.requesterId, userId2), eq(friendships.addresseeId, userId1))
          ),
          eq(friendships.status, "accepted")
        )
      )
      .limit(1);
    
    return !!friendship;
  }

  async getFriendSuggestions(userId: string): Promise<User[]> {
    // Get users who are not friends and not blocked
    const existingConnections = await db
      .select({ connectedUserId: sql<string>`CASE WHEN ${friendships.requesterId} = ${userId} THEN ${friendships.addresseeId} ELSE ${friendships.requesterId} END` })
      .from(friendships)
      .where(
        and(
          or(
            eq(friendships.requesterId, userId),
            eq(friendships.addresseeId, userId)
          ),
          inArray(friendships.status, ["accepted", "pending", "blocked"])
        )
      );

    const connectedUserIds = existingConnections.map(c => c.connectedUserId);
    connectedUserIds.push(userId); // Exclude self

    return await db
      .select()
      .from(users)
      .where(
        and(
          not(inArray(users.id, connectedUserIds)),
          not(eq(users.isBanned, true))
        )
      )
      .limit(10);
  }

  async removeFriend(userId1: string, userId2: string): Promise<void> {
    await db
      .delete(friendships)
      .where(
        and(
          or(
            and(eq(friendships.requesterId, userId1), eq(friendships.addresseeId, userId2)),
            and(eq(friendships.requesterId, userId2), eq(friendships.addresseeId, userId1))
          ),
          eq(friendships.status, "accepted")
        )
      );
  }

  // Post operations
  async createPost(post: InsertPost): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();
    return newPost;
  }

  async getPosts(userId?: string): Promise<any[]> {
    let query = db
      .select({
        id: posts.id,
        content: posts.content,
        likes: posts.likes,
        createdAt: posts.createdAt,
        author: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          username: users.username,
          profileImageUrl: users.profileImageUrl,
        },
      })
      .from(posts)
      .innerJoin(users, eq(posts.authorId, users.id))
      .orderBy(desc(posts.createdAt));

    if (userId) {
      query = query.where(eq(posts.authorId, userId));
    }

    return await query;
  }

  async likePost(postId: string, userId: string): Promise<void> {
    // Check if already liked
    const [existingLike] = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));

    if (!existingLike) {
      await db.insert(postLikes).values({ postId, userId });
      await db
        .update(posts)
        .set({ likes: sql`${posts.likes} + 1` })
        .where(eq(posts.id, postId));
    }
  }

  async unlikePost(postId: string, userId: string): Promise<void> {
    const deletedRows = await db
      .delete(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));

    if (deletedRows) {
      await db
        .update(posts)
        .set({ likes: sql`${posts.likes} - 1` })
        .where(eq(posts.id, postId));
    }
  }

  async addComment(postId: string, authorId: string, content: string): Promise<Comment> {
    const [comment] = await db
      .insert(comments)
      .values({ postId, authorId, content })
      .returning();
    return comment;
  }

  async getComments(postId: string): Promise<Comment[]> {
    return await db
      .select({
        id: comments.id,
        postId: comments.postId,
        authorId: comments.authorId,
        content: comments.content,
        createdAt: comments.createdAt,
        author: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          username: users.username,
          profileImageUrl: users.profileImageUrl,
        },
      })
      .from(comments)
      .innerJoin(users, eq(comments.authorId, users.id))
      .where(eq(comments.postId, postId))
      .orderBy(desc(comments.createdAt));
  }

  async deletePost(postId: string): Promise<void> {
    await db.delete(posts).where(eq(posts.id, postId));
  }

  // Message operations
  async sendMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  async getMessages(userId1: string, userId2: string): Promise<Message[]> {
    return await db
      .select({
        id: messages.id,
        senderId: messages.senderId,
        receiverId: messages.receiverId,
        content: messages.content,
        isRead: messages.isRead,
        createdAt: messages.createdAt,
        sender: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          username: users.username,
          profileImageUrl: users.profileImageUrl,
        },
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(
        or(
          and(eq(messages.senderId, userId1), eq(messages.receiverId, userId2)),
          and(eq(messages.senderId, userId2), eq(messages.receiverId, userId1))
        )
      )
      .orderBy(messages.createdAt);
  }

  async markMessagesAsRead(senderId: string, receiverId: string): Promise<void> {
    await db
      .update(messages)
      .set({ isRead: true })
      .where(
        and(
          eq(messages.senderId, senderId),
          eq(messages.receiverId, receiverId),
          eq(messages.isRead, false)
        )
      );
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(
        and(
          eq(messages.receiverId, userId),
          eq(messages.isRead, false)
        )
      );
    
    return result.count;
  }

  async getConversations(userId: string): Promise<any[]> {
    // Get latest message for each conversation
    const conversations = await db
      .select({
        partnerId: sql<string>`CASE WHEN ${messages.senderId} = ${userId} THEN ${messages.receiverId} ELSE ${messages.senderId} END`,
        lastMessage: messages.content,
        lastMessageTime: messages.createdAt,
        isRead: messages.isRead,
        senderId: messages.senderId,
      })
      .from(messages)
      .where(
        or(
          eq(messages.senderId, userId),
          eq(messages.receiverId, userId)
        )
      )
      .orderBy(desc(messages.createdAt));

    // Group by partner and get the most recent message
    const grouped = conversations.reduce((acc, conv) => {
      if (!acc[conv.partnerId]) {
        acc[conv.partnerId] = conv;
      }
      return acc;
    }, {} as Record<string, any>);

    // Get partner details
    const partnerIds = Object.keys(grouped);
    if (partnerIds.length === 0) return [];

    const partners = await db
      .select()
      .from(users)
      .where(inArray(users.id, partnerIds));

    return partnerIds.map(partnerId => ({
      partner: partners.find(p => p.id === partnerId),
      lastMessage: grouped[partnerId].lastMessage,
      lastMessageTime: grouped[partnerId].lastMessageTime,
      unread: grouped[partnerId].senderId !== userId && !grouped[partnerId].isRead,
    }));
  }

  // Call operations
  async createCall(call: InsertCall): Promise<Call> {
    const [newCall] = await db.insert(calls).values(call).returning();
    return newCall;
  }

  async endCall(callId: string, duration: number): Promise<void> {
    await db
      .update(calls)
      .set({
        status: "ended",
        duration,
        endedAt: new Date(),
      })
      .where(eq(calls.id, callId));
  }

  async getCallHistory(userId: string): Promise<Call[]> {
    return await db
      .select({
        id: calls.id,
        callerId: calls.callerId,
        receiverId: calls.receiverId,
        type: calls.type,
        status: calls.status,
        duration: calls.duration,
        startedAt: calls.startedAt,
        endedAt: calls.endedAt,
        caller: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          username: users.username,
          profileImageUrl: users.profileImageUrl,
        },
      })
      .from(calls)
      .innerJoin(users, eq(calls.callerId, users.id))
      .where(
        or(
          eq(calls.callerId, userId),
          eq(calls.receiverId, userId)
        )
      )
      .orderBy(desc(calls.startedAt));
  }

  // Notification operations
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId));
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.isRead, false)
        )
      );
    
    return result.count;
  }
}

export const storage = new DatabaseStorage();
