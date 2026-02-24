"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Send,
  Image as ImageIcon,
  XCircle,
  FileText,
  Calendar,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { showSuccess, showError } from "../utils/toast";
import PostItem from "../components/social/PostItem"; // Importar o novo PostItem
import { Progress } from "@/components/ui/progress"; // Importar Progress

interface Post {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  authorPosition: string | null; // Adicionado para resolver o erro de TypeScript
  content: string;
  timestamp: number;
  imageUrl?: string | null;
  documentUrl?: string | null;
  fileName?: string | null;
  likeCount: number;
  commentCount: number;
  reactions: Record<string, number>;
  editedAt?: number; // NOVO: Adicionado campo editedAt
}

interface Comment {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  content: string;
  timestamp: number;
  likeCount?: number; // New
  parentId?: string; // New
  replyToAuthorName?: string; // New
}

type ReactionType = 'like' | 'clap' | 'love' | 'heart' | 'idea' | 'laugh';

const SocialFeedPage = () => {
  const navigate = useNavigate();
  const { currentUser, userProfile, userRole, createPost, deletePost, updatePost, reportPost, reportComment, toggleReaction, getUserReaction, getUsersForReaction, addCommentToPost, getCommentsForPost, deleteComment, toggleCommentReaction, getCommentReaction, subscribeToPosts } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostFile, setNewPostFile] = useState<File | null>(null);
  const [newPostFilePreview, setNewPostFilePreview] = useState<string | null>(null);
  const [newPostFileType, setNewPostFileType] = useState<'image' | 'document' | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [dialogImageSrc, setDialogImageSrc] = useState<string | null>(null);

  const isAdmin = userRole === "admin";

  const POST_CHAR_LIMIT = 3000; // Limite de caracteres para posts

  const getInitials = useCallback((email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  }, []);

  useEffect(() => {
    setLoadingPosts(true);
    const unsubscribe = subscribeToPosts((fetchedPosts) => {
      setPosts(fetchedPosts);
      setLoadingPosts(false);
    });

    return () => unsubscribe(); // Cleanup on unmount
  }, [subscribeToPosts]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewPostFile(file);
      if (file.type.startsWith('image/')) {
        setNewPostFileType('image');
        setNewPostFilePreview(URL.createObjectURL(file));
      } else {
        setNewPostFileType('document');
        setNewPostFilePreview(null);
      }
    } else {
      setNewPostFile(null);
      setNewPostFilePreview(null);
      setNewPostFileType(null);
    }
  };

  const handleRemoveFile = () => {
    setNewPostFile(null);
    setNewPostFilePreview(null);
    setNewPostFileType(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim() && !newPostFile) {
      showError("O post não pode estar vazio e sem arquivo.");
      return;
    }
    setLoadingPosts(true); // Keep loading state for the actual DB operation
    try {
      await createPost(newPostContent, newPostFile, newPostFileType, (progress) => {
        setUploadProgress(progress);
      });
      // The `subscribeToPosts` listener will automatically update the `posts` state.
      // No need for `setPosts((prevPosts) => [newPost, ...prevPosts]);` here.
      setNewPostContent("");
      handleRemoveFile();
      setUploadProgress(0);
    } catch (error: any) {
      showError(`Erro ao criar post: ${error.message}`);
    } finally {
      setLoadingPosts(false); // Reset loading state
    }
  };

  const handleDeletePost = useCallback(async (postId: string, imageUrl?: string | null, documentUrl?: string | null) => {
    try {
      await deletePost(postId, imageUrl, documentUrl);
      // The `subscribeToPosts` listener will automatically update the `posts` state.
      // No need for `setPosts((prevPosts) => prevPosts.filter((post) => post.id !== deletedPostId));` here.
    } catch (error: any) {
      showError(`Erro ao excluir post: ${error.message}`);
    }
  }, [deletePost]);

  const handleImageClick = useCallback((imageUrl: string) => {
    setDialogImageSrc(imageUrl);
    setIsImageDialogOpen(true);
  }, []);

  // Callback para adicionar comentário que também refetch posts
  const handleAddCommentToPost = useCallback(async (postId: string, content: string, parentId?: string, replyToAuthorName?: string) => {
    try {
      const { newComment, newCommentCount } = await addCommentToPost(postId, content, parentId, replyToAuthorName);
      // Update the specific post's comment count in the local state
      setPosts((prevPosts) =>
        prevPosts.map((post) =>
          post.id === postId ? { ...post, commentCount: newCommentCount } : post
        )
      );
      return { newComment, newCommentCount }; // Return for PostItem's local comment state
    } catch (error) {
      showError("Erro ao enviar resposta.");
      throw error;
    }
  }, [addCommentToPost]);

  // Callback para deletar comentário que também refetch posts
  const handleDeleteCommentFromPost = useCallback(async (postId: string, commentId: string) => {
    try {
      const { deletedCommentId, newCommentCount } = await deleteComment(postId, commentId);
      // Update the specific post's comment count in the local state
      setPosts((prevPosts) =>
        prevPosts.map((post) =>
          post.id === postId ? { ...post, commentCount: newCommentCount } : post
        )
      );
      return { deletedCommentId, newCommentCount }; // Return for PostItem's local comment state
    } catch (error) {
      showError("Erro ao excluir comentário.");
      throw error;
    }
  }, [deleteComment]);

  // NOVO: Função para atualizar o post no estado local após edição
  const handlePostUpdated = useCallback((updatedPost: Post) => {
    setPosts((prevPosts) =>
      prevPosts.map((post) => (post.id === updatedPost.id ? updatedPost : post))
    );
  }, []);

  return (
    <Layout>
      <div className="container mx-auto p-4">
        <div className="relative p-6 mb-8 rounded-lg bg-gradient-to-r from-[#1c64be] to-[#1d83b6] text-white shadow-lg dark:from-[#0B0F1A] dark:to-[#1C2230]">
          {isAdmin && (
            <Button
              variant="secondary"
              size="sm"
              className="absolute top-4 right-4"
              onClick={() => navigate('/scheduled-posts')}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Posts Agendados
            </Button>
          )}
          <h1 className="text-2xl font-bold">Feed Social</h1>
          <p className="text-sm opacity-90">Compartilhe notícias, atualizações e interaja com a equipe.</p>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card className="mb-8 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Criar Novo Post</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start space-x-4 mb-4">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={userProfile?.photoURL || currentUser?.photoURL || undefined} alt={userProfile?.displayName || currentUser?.email || "User"} className="object-cover" loading="lazy" />
                  <AvatarFallback>{getInitials(userProfile?.email || currentUser?.email)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Textarea
                    placeholder="O que você gostaria de compartilhar?"
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    className="resize-none"
                    rows={3}
                    maxLength={POST_CHAR_LIMIT} // Limite de caracteres
                  />
                  <p className="text-xs text-muted-foreground text-right mt-1">
                    {newPostContent.length}/{POST_CHAR_LIMIT}
                  </p>
                </div>
              </div>
              {newPostFilePreview && newPostFileType === 'image' && (
                <div className="relative mb-4">
                  <img src={newPostFilePreview} alt="Pré-visualização da imagem" className="max-h-60 w-full object-cover rounded-md" loading="lazy" />
                  <Button variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={handleRemoveFile}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {newPostFile && newPostFileType === 'document' && (
                <div className="relative mb-4 flex items-center space-x-2 p-2 border rounded-md bg-muted">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{newPostFile.name}</span>
                  <Button variant="destructive" size="icon" className="ml-auto h-6 w-6" onClick={handleRemoveFile}>
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {uploadProgress > 0 && uploadProgress < 100 && (
                <Progress value={uploadProgress} className="w-full h-2.5 mb-4" /> // Usando Progress
              )}
              <div className="flex justify-between items-center mt-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"
                />
                <Button variant="ghost" onClick={() => fileInputRef.current?.click()}>
                  <ImageIcon className="mr-2 h-4 w-4" /> Adicionar Mídia
                </Button>
                <Button onClick={handleCreatePost} disabled={loadingPosts || (!newPostContent.trim() && !newPostFile)}>
                  <Send className="mr-2 h-4 w-4" /> Postar
                </Button>
              </div>
            </CardContent>
          </Card>

          {loadingPosts && posts.length === 0 ? (
            <p>Carregando posts...</p>
          ) : posts.length === 0 ? (
            <p className="text-muted-foreground text-center">Nenhum post ainda. Seja o primeiro a compartilhar!</p>
          ) : (
            <div className="space-y-8">
              {posts.map((post) => (
                <PostItem
                  key={post.id}
                  post={post}
                  currentUserUid={currentUser?.uid}
                  userRole={userRole}
                  isAdmin={isAdmin}
                  getInitials={getInitials}
                  onDeletePost={handleDeletePost}
                  updatePost={updatePost} // Passando a função updatePost
                  reportPost={reportPost} // Passando a função reportPost
                  reportComment={reportComment} // NOVO: Passando a função reportComment
                  toggleReaction={toggleReaction}
                  getUserReaction={getUserReaction}
                  getUsersForReaction={getUsersForReaction}
                  addCommentToPost={handleAddCommentToPost}
                  getCommentsForPost={getCommentsForPost}
                  deleteComment={handleDeleteCommentFromPost}
                  onImageClick={handleImageClick}
                  toggleCommentReaction={toggleCommentReaction}
                  getCommentReaction={getCommentReaction}
                  onPostUpdated={handlePostUpdated} // NOVO: Passando o callback
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
        <DialogContent className="max-w-full h-full flex items-center justify-center p-0 bg-transparent border-none shadow-none">
          {dialogImageSrc && (
            <img
              src={dialogImageSrc}
              alt="Expanded Image"
              className="max-h-[90vh] max-w-[90vw] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default SocialFeedPage;